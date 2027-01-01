import test from 'node:test';
import assert from 'node:assert/strict';
import {gateway} from '../function.mjs';
import {makeApp} from '../api.mjs';
import {PGlite} from '@electric-sql/pglite';
import {randomBytes} from 'node:crypto';
import {migrate} from '../db.mjs';

test('Vercel adapter, fail closed, same-origin OTP session and no credit at signup',async t=>{
  const origin='https://hcs.example.test';
  const env={HCS_ENABLE_PLATFORM:'yes',BYTID_LIVE_KEY:'mock',HCS_ORIGIN:origin};
  const get=path=>new Request(origin+'/api/'+path);
  assert.equal((await gateway({})(get('health'))).status,503);
  assert.equal((await gateway({...env,VERCEL_GIT_COMMIT_REF:'staging'})(get('health'))).status,503);
  const closed=gateway({...env,HCS_ENABLE_PLATFORM:'no'});
  const health=await closed(get('heritage?route=health'));
  assert.equal(health.status,503);
  assert.equal((await health.json()).code,'PLATFORM_CLOSED');
  assert.equal((await closed(new Request(origin+'/api/auth/start',{method:'POST'}))).status,503);
  const db=new PGlite();
  await migrate(db);
  let codes;
  const app=await makeApp({origin,db,operations:{},secret:randomBytes(32).toString('hex'),deliver:async d=>{codes=d}});
  t.after(async()=>{await app.close();await db.close()});
  const handle=gateway(env,async()=>app);
  const post=(path,data,source=origin)=>handle(new Request(origin+'/api/'+path,{method:'POST',
    headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(data)}));
  assert.equal((await handle(get('heritage?route=health'))).status,200);
  assert.equal((await post('auth/start',{},'https://other.example')).status,403);
  const response=await post('heritage?route=auth%2Fstart',{kind:'signup',email:'signup@example.test',phone:'08000000155'});
  const {token}=await response.json();
  const login=await post('auth/finish',{token,sms:codes.sms,mail:codes.mail,pin:'sample-passphrase-only'});
  const cookie=login.headers.get('set-cookie');
  assert.match(cookie,/Secure/);
  const profile=await handle(new Request(origin+'/api/profile',{headers:{cookie:cookie.split(';')[0]}}));
  assert.equal((await profile.json()).state,'draft');
  assert.equal((await db.query('SELECT * FROM hcs_credit_reviews')).rows.length,0);
});