import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {pilotDatabase} from '../pilot.mjs';
import {makeApp} from '../api.mjs';
import {randomBytes} from 'node:crypto';

test('local device pilot rejects production, contact challenges and sandbox requests',async t=>{
  const db=new PGlite();
  const origin='http://localhost:4191';
  const config={db,pilot:true,origin,secret:randomBytes(32).toString('hex')};
  await assert.rejects(makeApp(config));
  await assert.rejects(makeApp({...config,board:true,sandbox:{}}));
  await pilotDatabase(db);
  const app=await makeApp({...config,board:true});
  t.after(async()=>{await app.close();await db.close()});
  const send=(path,payload)=>app.inject({method:payload?'POST':'GET',url:'/api/'+path,headers:{origin,host:'localhost:4191'},payload});
  assert.equal((await send('account')).statusCode,401);
  assert.equal((await send('auth/start',{})).statusCode,404);
  assert.equal((await send('account/sandbox',{})).statusCode,404);
  assert.equal((await send('pilot/remove',{})).statusCode,401);
  const {token,options}=(await send('passkeys/options',{kind:'create'})).json();
  assert.equal(options.authenticatorSelection.userVerification,'required');
  assert.equal(options.rp.id,'localhost');
  assert.equal((await send('passkeys/verify',{token,response:{id:'invalid'}})).statusCode,401);
  assert.equal((await db.query('SELECT * FROM hcs_users')).rows.length,0);
});