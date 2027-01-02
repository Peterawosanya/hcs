import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {PGlite} from '@electric-sql/pglite';
import {sandboxChecks} from '../functional.mjs';
import {privatePilot} from '../private-pilot.mjs';
import {gateway} from '../function.mjs';
import {checkRuntime} from '../runtime.mjs';
import {migrate} from '../db.mjs';

const key=()=>randomBytes(32).toString('hex');
const users={'1001':key(),'1002':key(),'1003':key()};
const origin='https://private.example.test';
const env={HCS_ENABLE_PLATFORM:'no',HCS_ENABLE_TERMII:'no',HCS_PRIVATE_PILOT:'synthetic',
  HCS_ORIGIN:origin,HCS_PILOT_DATABASE_ID:randomUUID(),HCS_PILOT_USERS:JSON.stringify(users),
  HCS_MASTER_KEY:key(),HCS_RUNTIME_DATABASE_URL:'postgresql://hcs_runtime:fixture@db.example.test/postgres'};
test('pilot refuses unsafe settings before connecting and branch disables Vercel',async()=>{
  let calls=0;
  for(const change of [{HCS_ENABLE_PLATFORM:'yes'},{HCS_PRIVATE_PILOT:''},{HCS_PRIVATE_PILOT:'live'},{HCS_PRIVATE_PILOT:'sandbox',BYTID_SANDBOX_KEY:'uvk_live_invalid'},{HCS_PILOT_USERS:'{}'},
    {HCS_ORIGIN:'http://private.example.test'},{BYTID_LIVE_KEY:'fixture'},{SUPABASE_SERVICE_ROLE_KEY:'fixture'},
    {TERMII_API_KEY:'fixture'},{RESEND_API_KEY:'fixture'},{HCS_RUNTIME_DATABASE_URL:'postgresql://postgres:fixture@db.example.test/postgres'}])
    await assert.rejects(privatePilot({...env,...change},()=>{calls++}));
  assert.equal(calls,0);
  const branch='dev/execution-13-functional-pilot';
  const config=JSON.parse(await readFile(new URL('../../vercel.json',import.meta.url),'utf8'));
  assert.equal(config.git.deploymentEnabled[branch],false);
  const handle=gateway({...env,VERCEL_GIT_COMMIT_REF:branch,HCS_ENABLE_PLATFORM:'yes',BYTID_LIVE_KEY:'fixture'},()=>{calls++});
  assert.equal((await handle(new Request(origin+'/api/health'))).status,503);
  assert.equal(calls,0);
});

const fixtures={HCS_PRIVATE_PILOT:'sandbox',BYTID_SANDBOX_KEY:'uvk_test_fixture',
  HCS_SANDBOX_BVN:'00000000001',HCS_SANDBOX_NIN:'00000000002'};
function transport(){
  const attempts=new Map();
  let reject=false;
  async function request(url,options){
    const path=new URL(url).pathname;
    const body=options.body&&JSON.parse(options.body);
    const reply=data=>Response.json({success:true,data:{environment:'test',...data}});
    if(/^\/v1\/identity\/(bvn|nin)$/.test(path)){
      const method=path.split('/').pop();
      assert.equal(body.id_number,fixtures['HCS_SANDBOX_'+method.toUpperCase()]);
      attempts.set(body.reference,{method,id:randomUUID(),matches:0});
      return reply({reference:body.reference,service:method,status:'verified'});
    }
    if(path==='/v1/liveness/sessions'){
      const {id}=attempts.get(body.reference.replace(/-face$/,''));
      return reply({id,reference:body.reference,status:'pending',url:'https://bytid.com/liveness/'+id+'#fixture'});
    }
    if(options.method==='GET'){
      const [ref,{id}]=[...attempts].find(([,a])=>path==='/v1/liveness/sessions/'+a.id);
      return reply({id,reference:ref+'-face',status:'passed',live:true,usable_for_face_match:true});
    }
    const attempt=attempts.get(body.reference.replace(/-match$/,''));
    assert.equal(path,'/v1/identity/'+attempt.method+'/face-match');
    assert.equal(body.liveness_session_id,attempt.id);
    attempt.matches++;
    return reply({service:attempt.method+'_face_match',reference:body.reference,status:'verified',
      face_match:{status:reject?'not_matched':'matched'}});
  }
  return {request,attempts,reject:()=>{reject=true}};
}
test('offline counterfactual responses for one reference and session',async()=>{
  const mock=transport(),checks=sandboxChecks(fixtures,mock.request);
  const reference=randomUUID();
  const result=await checks.start('nin',reference);
  const row={provider_id:result.id,reference,method:'nin'};
  assert.equal(await checks.refresh(row,result.number),'verified');
  mock.reject();
  assert.equal(await checks.refresh(row,result.number),'face_mismatch');
  assert.equal(mock.attempts.size,1);
});

for(const mode of ['synthetic','sandbox'])test(mode+' signup, restart, recovery, ID submission and reviewer isolation',async t=>{
  const sandbox=mode==='sandbox',mock=transport();
  const dir=await mkdtemp(join(tmpdir(),'private-hcs-'));
  const data=join(dir,'pg');
  let db=new PGlite(data),app;
  t.after(async()=>{await app?.close();await db.close();await rm(dir,{recursive:true,force:true,maxRetries:3})});
  await mkdir(join(dir,'assets'));
  for(const file of ['index.html','heritage-logo.jpeg','assets/test.js'])await writeFile(join(dir,file),'test');
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
  await migrate(db);
  for(const name of ['004-runtime','pilot-only'])await db.exec(await readFile(new URL('../migrations/'+name+'.sql',import.meta.url),'utf8'));
  const connect=async()=>{
    await db.exec('SET ROLE hcs_runtime');
    await checkRuntime(db);
    return {query:(...a)=>db.query(...a),transaction:fn=>db.transaction(fn),close:async()=>{}};
  };
  await assert.rejects(privatePilot(env,connect,dir),/Wrong pilot database/);
  if(sandbox){
    await db.exec('RESET ROLE');
    await db.exec(await readFile(new URL('../migrations/functional-only.sql',import.meta.url),'utf8'));
    await db.exec('SET ROLE hcs_runtime');
    await assert.rejects(db.query('SELECT id FROM hcs_private_pilot'));
  }
  const marker=sandbox?'SELECT id FROM hcs_functional_pilot':'SELECT id FROM hcs_private_pilot';
  const settings={...env,...(sandbox?fixtures:{}),HCS_PILOT_DATABASE_ID:(await db.query(marker)).rows[0].id};
  const launch=()=>privatePilot(settings,connect,dir,mock.request);
  app=await launch();
  const headers={origin,host:new URL(origin).host,'x-forwarded-proto':'https'};
  for(const url of ['/','/assets/test.js','/signup','/api/health','/api/account'])
    assert.equal((await app.inject({url,headers})).statusCode,401);
  let id='1001',cookie='';
  const auth=()=> 'Basic '+Buffer.from(id+':'+users[id]).toString('base64');
  const call=(path,payload)=>app.inject({url:'/api/'+path,headers:{...headers,cookie,authorization:auth()},method:payload?'POST':'GET',payload});
  assert.equal((await app.inject({url:'/',headers:{...headers,authorization:auth(),'x-forwarded-proto':'http'}})).statusCode,403);
  const fixture=(await call('health')).json().fixture;
  assert.equal((await call('auth/start',{kind:'signup',...fixture,email:'other@example.test'})).statusCode,400);
  async function enter(kind,pin){
    const details=(await call('health')).json().fixture;
    const result=await call('auth/start',{kind,pin,...details});
    assert.equal(result.statusCode,200);
    const {test:codes,token}=result.json();
    const response=await call('auth/finish',{pin,token,...codes});
    assert.equal(response.statusCode,200);
    if(kind!=='recover'){
      assert.match(response.headers['set-cookie'],/Secure/);
      cookie=response.headers['set-cookie'].split(';')[0];
    }
  }
  await enter('signup',key());
  assert.equal((await call('profile',{name:'Unassigned'})).statusCode,400);
  assert.equal((await call('profile',{name:fixture.name})).statusCode,200);
  assert.equal((await call('staff/customers')).statusCode,403);
  id='1002';
  assert.equal((await call('account')).statusCode,401);
  id='1001';
  await app.close();await db.close();db=new PGlite(data);app=await launch();
  assert.equal((await call('profile')).json().name,fixture.name);
  const pass=key();
  await enter('recover',pass);
  assert.equal((await call('account')).statusCode,401);
  cookie='';
  await enter('login',pass);
  for(const method of ['bvn','nin']){
    const start=await call('profile/check',{method,action:'start',consent:true});
    assert.equal(start.statusCode,200);
    if(sandbox){
      assert.match(start.json().checks.find(c=>c.method===method).url,/^https:\/\/bytid.com\/liveness\//);
      const {rows:[row]}=await db.query('SELECT * FROM hcs_identity WHERE method=$1',[method]);
      assert.equal(mock.attempts.get(row.reference).id,row.provider_id);
      assert.ok(!row.link.includes('#fixture'));
      if(method==='bvn'){await app.close();app=await launch()}
    }
    const refresh=()=>call('profile/check',{method,action:'refresh'});
    assert.equal((await refresh()).statusCode,200);
    assert.equal((await refresh()).statusCode,409);
  }
  if(sandbox)assert.deepEqual([...mock.attempts.values()].map(a=>a.matches),[1,1]);
  else assert.equal(mock.attempts.size,0);
  assert.equal((await call('profile/submit',{})).statusCode,200);
  assert.equal((await call('services/credit/share-test',{consent:true})).statusCode,404);
  const customer=cookie;
  id='1002';cookie='';
  const reviewerPin=key();
  await enter('signup',reviewerPin);
  await db.exec("RESET ROLE; UPDATE hcs_users SET role='reviewer' WHERE id NOT IN (SELECT owner FROM hcs_profiles); SET ROLE hcs_runtime");
  const list=(await call('staff/customers')).json();
  assert.equal(list.length,1);
  assert.equal((await call('staff/decision',{owner:list[0].owner,state:'approved'})).statusCode,200);
  id='1001';cookie=customer;
  assert.equal((await call('profile')).json().state,'approved');
  if(sandbox){
    id='1002';cookie='';
    await enter('login',reviewerPin);
    assert.equal((await call('staff/credit',{owner:list[0].owner})).statusCode,404);
    const staffCookie=cookie;
    mock.reject();
    id='1003';cookie='';
    await enter('signup',key());
    const {name}=(await call('health')).json().fixture;
    assert.equal((await call('profile',{name})).statusCode,200);
    const start=await call('profile/check',{method:'nin',action:'start',consent:true});
    assert.equal(start.statusCode,200);
    const rejected=await call('profile/check',{method:'nin',action:'refresh'});
    assert.equal(rejected.json().checks[0].state,'face_mismatch');
    assert.equal(rejected.json().checks[0].url,undefined);
    assert.equal((await call('profile/submit',{})).statusCode,409);
    const failed=(await db.query("SELECT * FROM hcs_identity WHERE state='face_mismatch'")).rows[0];
    assert.equal(mock.attempts.get(failed.reference).id,failed.provider_id);
    assert.equal(failed.link,null);
    const audit=await db.query("SELECT event FROM hcs_audit WHERE subject=$1 AND event='sandbox.nin.face_mismatch'",[failed.reference]);
    assert.equal(audit.rows.length,1);
    id='1002';cookie=staffCookie;
    const review=(await call('staff/customers')).json().find(c=>c.owner===failed.owner);
    assert.equal(review.nin,'face_mismatch');
    assert.equal((await call('staff/decision',{owner:review.owner,state:'approved'})).statusCode,409);
  }
  assert.equal((await db.query('SELECT 1 FROM hcs_credit_reviews')).rows.length,0);
});