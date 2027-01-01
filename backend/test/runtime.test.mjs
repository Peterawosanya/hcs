import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {migrate} from '../db.mjs';
import {vault} from '../security.mjs';
import {makeApp} from '../api.mjs';
import {runtimeUrl,checkRuntime,readiness} from '../runtime.mjs';
import {gateway} from '../function.mjs';

const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'dev/execution-09-11',HCS_ENABLE_PLATFORM:'no',
  HCS_ORIGIN:'https://preview.example.test',HCS_READINESS_TOKEN:randomBytes(32).toString('hex')};
test('scoped credential and private readiness cannot open public signup',async()=>{
  const scoped='postgresql://hcs_runtime.project:fixture@pool.example.test/postgres?sslmode=require';
  const settings={...env,HERITAGE_DEVELOPMENT_POSTGRES_URL:scoped};
  assert.throws(()=>runtimeUrl(settings));
  const dedicated={...env,HCS_RUNTIME_DATABASE_URL:scoped,HCS_ENABLE_PLATFORM:'yes',HCS_MASTER_KEY:randomBytes(32).toString('hex')};
  assert.equal(runtimeUrl(dedicated),scoped);
  assert.throws(()=>runtimeUrl({DATABASE_URL:scoped}));
  const standalone={...dedicated,VERCEL_ENV:undefined};
  assert.equal(runtimeUrl(standalone),scoped);
  for(const name of ['PGPASSWORD','MIGRATION_DATABASE_URL','HERITAGE_DEVELOPMENT_SUPABASE_SERVICE_ROLE_KEY'])
    assert.throws(()=>runtimeUrl({...standalone,[name]:'fixture'}));
  assert.throws(()=>runtimeUrl({...dedicated,HCS_MASTER_KEY:env.HCS_READINESS_TOKEN}));
  for(const key of ['HERITAGE_DEVELOPMENT_POSTGRES_URL','SUPABASE_SERVICE_ROLE_KEY','POSTGRES_PASSWORD','DATABASE_URL','SUPABASE_SECRET_KEY'])
    assert.throws(()=>runtimeUrl({...dedicated,[key]:'fixture'}));
  assert.throws(()=>runtimeUrl({...settings,VERCEL_ENV:'production'}));
  assert.throws(()=>runtimeUrl({...settings,HCS_RUNTIME_DATABASE_URL:scoped.replace('hcs_runtime','postgres')}));
  assert.throws(()=>runtimeUrl({...settings,HCS_RUNTIME_DATABASE_URL:scoped+'&user=postgres'}));
  const url=env.HCS_ORIGIN+'/api/internal/readiness';
  const request=new Request(url,{headers:{authorization:'Bearer '+env.HCS_READINESS_TOKEN}});
  const connect=async()=>({close:async()=>{}});
  assert.equal((await gateway(env)(new Request(url))).status,404);
  assert.equal((await readiness(request,{...env,VERCEL_ENV:'production'},connect)).status,404);
  assert.equal((await readiness(request,{...env,HCS_ENABLE_PLATFORM:'yes'},connect)).status,404);
  assert.deepEqual(await (await readiness(request,env,connect)).json(),{database:'ready',onboarding:false});
  assert.equal((await readiness(request,env,async()=>{throw Error('private')})).status,503);
  assert.equal((await gateway(env)(new Request(env.HCS_ORIGIN+'/api/health'))).status,503);
});

test('dedicated runtime handles signup, sessions and recovery without admin write access',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'hcs-isolated-'));
  const data=join(directory,'db');
  let db=new PGlite(data);
  let app;
  t.after(async()=>{
    try{await app?.close()}finally{
      if(!db.closed)await db.close();
      await rm(directory,{recursive:true,force:true,maxRetries:3});
    }
  });
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
  await migrate(db);
  const sql=await readFile(new URL('../migrations/004-runtime.sql',import.meta.url),'utf8');
  await db.exec(sql);
  await assert.rejects(db.exec(sql),/reviewed separately/);
  await assert.rejects(checkRuntime(db));
  await db.exec('SET ROLE hcs_runtime');
  await checkRuntime(db);
  for(const query of ["UPDATE hcs_users SET role='reviewer'",'UPDATE hcs_users SET credit_access=true',
    'DELETE FROM hcs_audit',"UPDATE hcs_audit SET event='fake'",'SELECT * FROM hcs_sandbox_checks',
    'DELETE FROM hcs_users','DELETE FROM hcs_credit_reviews']){
    await assert.rejects(db.query(query),/permission denied/);
  }
  const origin=env.HCS_ORIGIN;
  const probe=new Request(origin+'/api/internal/onboarding-test',{method:'POST',
    headers:{origin,authorization:'Bearer '+env.HCS_READINESS_TOKEN}});
  assert.equal((await gateway(env)(probe)).status,404);
  const settings={...env,HCS_ALLOW_SYNTHETIC_TEST:'yes'};
  const connect=async()=>({query:sql=>db.query(sql),transaction:fn=>db.transaction(fn),close:async()=>{}});
  const result=await readiness(probe,settings,connect);
  assert.deepEqual(await result.json(),{synthetic:'passed',rolledBack:true,onboarding:false});
  assert.equal((await db.query('SELECT 1 FROM hcs_audit')).rows.length,0);
  let codes;
  const provider=async(id,body,row)=>{
    if(id)return {id,reference:row.reference,environment:'live',status:'completed',outcome:'verified',
      id_type:row.method,verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}},liveness:{status:'passed'}};
    const requestId=randomUUID();
    return {id:requestId,reference:body.reference,status:'pending',url:'https://bytid.com/kyc/'+requestId+'#fake',
      environment:'live',expires_at:new Date(Date.now()+300000).toISOString()};
  };
  const secret=randomBytes(32).toString('hex');
  const launch=()=>makeApp({origin,db,secret,operations:{provider},deliver:async d=>{codes=d}});
  app=await launch();
  const restart=async(restore=false)=>{
    await app.close();
    const snapshot=restore?await db.dumpDataDir('none'):null;
    await db.close();
    db=snapshot?new PGlite(join(directory,'restored'),{loadDataDir:snapshot}):new PGlite(data);
    await db.exec('SET ROLE hcs_runtime');
    await checkRuntime(db);
    app=await launch();
  };
  let cookie='';
  const call=(path,payload)=>app.inject({url:'/api/'+path,method:payload?'POST':'GET',headers:{cookie,origin},payload});
  const auth=async (kind,n=1,pin='synthetic-passphrase')=>{
    const start=await call('auth/start',{kind,pin,email:'example'+n+'@example.test',phone:'0800000000'+n});
    assert.equal(start.statusCode,200,start.body);
    const response=await call('auth/finish',{...codes,pin,token:start.json().token});
    assert.equal(response.statusCode,200,response.body);
    if(kind!=='recover')cookie=response.headers['set-cookie'].split(';')[0];
  };
  await auth('signup');
  assert.equal((await readiness(probe,settings,connect)).status,503);
  assert.equal((await call('profile',{name:'Test Profile'})).statusCode,200);
  assert.equal((await call('staff/customers')).statusCode,403);
  await restart();
  assert.equal((await call('profile')).json().name,'Test Profile');
  const {rows:[stored]}=await db.query('SELECT id,contact,pin_hash,details FROM hcs_users JOIN hcs_profiles ON owner=id');
  assert.doesNotMatch(JSON.stringify(stored),/example.test|Test Profile|synthetic-passphrase/);
  assert.equal(vault(secret).open(stored.contact,stored.id).email,'example1@example.test');
  assert.throws(()=>vault(randomBytes(32).toString('hex')).open(stored.details,stored.id));
  await auth('recover',1,'replacement-passphrase');
  assert.equal((await call('account')).statusCode,401);
  assert.equal((await call('auth/start',{kind:'login',email:'example1@example.test',pin:'synthetic-passphrase'})).statusCode,401);
  cookie='';
  await auth('login',1,'replacement-passphrase');
  assert.equal((await call('profile')).json().name,'Test Profile');
  const submit=async()=>{
    for(const method of ['bvn','nin']){
      for(const action of ['start','refresh']){
        const response=await call('profile/check',{method,action,consent:true});
        assert.equal(response.statusCode,200,response.body);
      }
    }
    assert.equal((await call('profile/submit',{})).statusCode,200);
  };
  await submit();
  const customer=cookie;
  cookie='';
  await auth('signup',3);
  assert.equal((await call('profile')).json().name,'');
  assert.equal((await call('profile',{name:'Second Profile'})).statusCode,200);
  await submit();
  const second=cookie;
  await restart(true);
  cookie='';
  await auth('signup',2);
  await db.exec("RESET ROLE; UPDATE hcs_users SET role='reviewer' WHERE id NOT IN (SELECT owner FROM hcs_profiles); SET ROLE hcs_runtime");
  const list=(await call('staff/customers')).json();
  assert.equal(list.length,2,JSON.stringify(list));
  const first=list.find(row=>row.name==='Test Profile');
  const other=list.find(row=>row.name==='Second Profile');
  const decision={owner:other.owner,state:'declined',reason:'Details differ'};
  const reviewer=cookie;
  cookie=customer;
  assert.equal((await call('staff/decision',decision)).statusCode,403);
  cookie=reviewer;
  assert.equal((await call('staff/decision',{owner:first.owner,state:'approved'})).statusCode,200);
  assert.equal((await call('staff/decision',decision)).statusCode,200);
  assert.equal((await call('staff/decision',decision)).statusCode,409);
  cookie=second;
  const rejected=(await call('profile')).json();
  assert.equal(rejected.state,'declined');
  assert.equal(rejected.reason,'Details differ');
  cookie=customer;
  assert.equal((await call('profile')).json().state,'approved');
  assert.equal((await db.query('SELECT * FROM hcs_credit_reviews')).rows.length,0);
  assert.equal((await call('auth/logout',{})).statusCode,200);
});