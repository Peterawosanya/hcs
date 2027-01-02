import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {PGlite} from '@electric-sql/pglite';
import {privatePilot} from '../private-pilot.mjs';
import {gateway} from '../function.mjs';
import {checkRuntime} from '../runtime.mjs';
import {migrate} from '../db.mjs';

const key=()=>randomBytes(32).toString('hex');
const users={'1001':key(),'1002':key()};
const origin='https://private.example.test';
const env={HCS_ENABLE_PLATFORM:'no',HCS_ENABLE_TERMII:'no',HCS_PRIVATE_PILOT:'synthetic',
  HCS_ORIGIN:origin,HCS_PILOT_DATABASE_ID:randomUUID(),HCS_PILOT_USERS:JSON.stringify(users),
  HCS_MASTER_KEY:key(),HCS_RUNTIME_DATABASE_URL:'postgresql://hcs_runtime:fixture@db.example.test/postgres'};
test('pilot refuses unsafe settings before connecting and branch disables Vercel',async()=>{
  let calls=0;
  for(const change of [{HCS_ENABLE_PLATFORM:'yes'},{HCS_PRIVATE_PILOT:''},{HCS_PILOT_USERS:'{}'},
    {HCS_ORIGIN:'http://private.example.test'},{BYTID_LIVE_KEY:'fixture'},{SUPABASE_SERVICE_ROLE_KEY:'fixture'},
    {TERMII_API_KEY:'fixture'},{RESEND_API_KEY:'fixture'},{HCS_RUNTIME_DATABASE_URL:'postgresql://postgres:fixture@db.example.test/postgres'}])
    await assert.rejects(privatePilot({...env,...change},()=>{calls++}));
  assert.equal(calls,0);
  const branch='dev/execution-12-isolated-pilot';
  const config=JSON.parse(await readFile(new URL('../../vercel.json',import.meta.url),'utf8'));
  assert.equal(config.git.deploymentEnabled[branch],false);
  const handle=gateway({...env,VERCEL_GIT_COMMIT_REF:branch,HCS_ENABLE_PLATFORM:'yes',BYTID_LIVE_KEY:'fixture'},()=>{calls++});
  assert.equal((await handle(new Request(origin+'/api/health'))).status,503);
  assert.equal(calls,0);
});

test('protected synthetic signup, restart, recovery, ID submission and reviewer isolation',async t=>{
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
  const settings={...env,HCS_PILOT_DATABASE_ID:(await db.query('SELECT id FROM hcs_private_pilot')).rows[0].id};
  const launch=()=>privatePilot(settings,connect,dir);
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
  for(const method of ['bvn','nin'])for(const action of ['start','refresh'])
    assert.equal((await call('profile/check',{method,action,consent:true})).statusCode,200);
  assert.equal((await call('profile/submit',{})).statusCode,200);
  assert.equal((await call('services/credit/share-test',{consent:true})).statusCode,404);
  const customer=cookie;
  id='1002';cookie='';
  await enter('signup',key());
  await db.exec("RESET ROLE; UPDATE hcs_users SET role='reviewer' WHERE id NOT IN (SELECT owner FROM hcs_profiles); SET ROLE hcs_runtime");
  const list=(await call('staff/customers')).json();
  assert.equal(list.length,1);
  assert.equal((await call('staff/decision',{owner:list[0].owner,state:'approved'})).statusCode,200);
  id='1001';cookie=customer;
  assert.equal((await call('profile')).json().state,'approved');
  assert.equal((await db.query('SELECT 1 FROM hcs_credit_reviews')).rows.length,0);
});
