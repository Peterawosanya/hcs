import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {randomBytes,randomUUID} from 'node:crypto';
import {makeApp} from '../api.mjs';
import {migrate} from '../db.mjs';

test('customer onboarding, privacy, credit permissions and single reviewer decision',async t=>{
  const db=new PGlite();
  await migrate(db);await migrate(db);
  const origin='http://localhost:4193';
  const secret=randomBytes(32).toString('hex');
  let mismatch=true;
  const provider=async(id,body,row)=>id?{
    id,reference:mismatch?randomUUID():row.reference,environment:'test',status:'completed',outcome:'verified',
    id_type:row.method,verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}},
    liveness:{status:'passed'}
  }:{id:randomUUID(),reference:body.reference,expires_at:new Date().toISOString()};
  const operations={provider,synthetic:true};
  await assert.rejects(makeApp({db,origin:'https://test.example',secret,operations,deliver:async()=>{}}));
  const app=await makeApp({db,origin,secret,board:true,operations});
  t.after(async()=>{await app.close();await db.close()});
  const send=(cookie,path,payload)=>app.inject({method:payload?'POST':'GET',url:'/api/'+path,
    headers:{origin,host:'localhost:4193',cookie},payload});
  const pin='sample-test-passphrase';
  async function auth(n,kind='signup'){
    const email='local'+n+'@example.test';
    const start=await send('','auth/start',{kind,email,phone:'0800000012'+n,pin});
    const {token,test}=start.json();
    const res=await send('','auth/finish',{token,...test,pin});
    assert.equal(res.statusCode,200,res.body);
    return res.headers['set-cookie']?.split(';')[0];
  }
  const customer=await auth(1);
  const staff=await auth(2);
  const staffId=(await db.query('SELECT id FROM hcs_users ORDER BY created DESC LIMIT 1')).rows[0].id;
  await db.query("UPDATE hcs_users SET role='reviewer' WHERE id=$1",[staffId]);
  assert.equal((await send(customer,'staff/customers')).statusCode,403);
  assert.equal((await send(staff,'profile')).statusCode,403);
  assert.equal((await send(customer,'profile',{name:'Test Person'})).statusCode,200);
  assert.equal((await send(customer,'profile/submit',{})).statusCode,409);
  const start={method:'bvn',action:'start'};
  assert.equal((await send(customer,'profile/check',start)).statusCode,400);
  for(const method of ['bvn','nin']){
    const body={method,action:'start',consent:true};
    assert.equal((await send(customer,'profile/check',body)).statusCode,200);
    assert.equal((await send(customer,'profile/check',body)).statusCode,409);
    const refresh={method,action:'refresh'};
    if(mismatch)assert.equal((await send(customer,'profile/check',refresh)).statusCode,502);
    mismatch=false;
    assert.equal((await send(customer,'profile/check',refresh)).statusCode,200);
  }
  assert.equal((await send(customer,'profile/submit',{})).json().state,'submitted');
  const [{owner,name}]=(await send(staff,'staff/customers')).json();
  assert.equal(name,'Test Person');
  assert.equal((await send(customer,'profile/share-test',{consent:true})).statusCode,404);
  assert.equal((await send(customer,'services/credit/share-test',{consent:true})).statusCode,409);
  assert.equal((await db.query('SELECT * FROM hcs_credit_reviews')).rows.length,0);
  assert.equal((await send(staff,'staff/credit',{owner})).statusCode,403);
  await db.query('UPDATE hcs_users SET credit_access=true WHERE id=$1',[staffId]);
  assert.equal((await send(staff,'staff/credit',{owner})).statusCode,403);
  const decision={owner,state:'approved'};
  assert.equal((await send(customer,'staff/decision',decision)).statusCode,403);
  assert.equal((await send(staff,'staff/decision',decision)).statusCode,200);
  assert.equal((await send(staff,'staff/decision',decision)).statusCode,409);
  assert.equal((await send(customer,'profile')).json().state,'approved');
  assert.equal((await db.query('SELECT * FROM hcs_credit_reviews')).rows.length,0);
  assert.equal((await send(customer,'services/credit/share-test',{consent:false})).statusCode,400);
  assert.equal((await send(customer,'services/credit/share-test',{consent:true})).statusCode,200);
  assert.equal((await send(staff,'staff/credit',{owner})).statusCode,200);
  assert.ok((await send(staff,'staff/audit')).json().some(x=>x.event==='onboarding.approved'));
  await auth(1,'recover');
  assert.equal((await send(customer,'profile')).statusCode,401);
  assert.equal((await send(await auth(1,'login'),'profile')).json().state,'approved');
});

test('HTTPS operations with a mocked live provider protects links and disables test-only routes',async t=>{
  const db=new PGlite();
  await migrate(db);
  const origin='https://review.example.test';
  let codes;
  const id=randomUUID();
  const url='https://bytid.com/kyc/'+id+'#private-fixture';
  const provider=async(_,body)=>({id,reference:body.reference,environment:'live',status:'pending',url,
    expires_at:new Date(Date.now()+3600000).toISOString()});
  const app=await makeApp({db,origin,secret:randomBytes(32).toString('hex'),operations:{provider},deliver:async d=>{codes=d}});
  t.after(async()=>{await app.close();await db.close()});
  let cookie='';
  const send=(path,payload)=>app.inject({method:payload?'POST':'GET',url:'/api/'+path,headers:{origin,cookie},payload});
  const start=(await send('auth/start',{kind:'signup',email:'synthetic@example.test',phone:'08000000155'})).json();
  assert.equal(start.test,undefined);
  const login=await send('auth/finish',{token:start.token,sms:codes.sms,mail:codes.mail,pin:'review-test-password'});
  cookie=login.headers['set-cookie'].split(';')[0];
  assert.equal((await send('profile/share-test',{consent:true})).statusCode,404);
  assert.equal((await send('credit/self',{})).statusCode,404);
  assert.equal((await send('services/credit/share-test',{consent:true})).statusCode,404);
  await send('profile',{name:'Test Example'});
  const check=(await send('profile/check',{method:'nin',action:'start',consent:true})).json();
  assert.equal(check.checks[0].url,url);
  assert.ok(!(await db.query('SELECT link FROM hcs_identity')).rows[0].link.includes('private-fixture'));
  assert.ok(!(await db.query('SELECT details FROM hcs_profiles')).rows[0].details.includes('Test Example'));
  cookie='';
  assert.equal((await send('profile')).statusCode,401);
});