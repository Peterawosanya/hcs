import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {randomBytes} from 'node:crypto';
import {pilotDatabase} from '../pilot.mjs';
import {makeApp} from '../api.mjs';

test('pilot password, inbox verification, wrong code and replay',async t=>{
  const db=new PGlite();
  await pilotDatabase(db);
  let code;
  const email='pilot@example.invalid',password=randomBytes(20).toString('hex');
  const origin='http://localhost:4191';
  const app=await makeApp({db,origin,secret:randomBytes(32).toString('hex'),board:true,pilot:true,
    mail:async(to,value)=>{assert.equal(to,email);code=value}});
  t.after(async()=>{await app.close();await db.close()});
  const headers={origin,host:'localhost:4191'};
  const post=(route,payload)=>app.inject({method:'POST',url:'/api/pilot/'+route,headers,payload});
  const status=async()=> (await app.inject({url:'/api/account',headers})).json();
  assert.equal((await post('password',{email,password,register:true})).statusCode,200);
  assert.equal((await post('password',{email,password:password+'x',register:false})).statusCode,401);
  const login=await post('password',{email,password,register:false});
  assert.equal(login.statusCode,200);
  headers.cookie=login.headers['set-cookie'].split(';')[0];
  assert.equal((await status()).emailVerified,false);
  assert.equal((await post('send',{email:'other@example.invalid'})).statusCode,400);
  const sent=await post('send',{email});
  assert.deepEqual(sent.json(),{ok:true});
  assert.equal((await post('confirm',{code:'000000'})).statusCode,400);
  assert.equal((await post('confirm',{code})).statusCode,200);
  assert.equal((await post('confirm',{code})).statusCode,400);
  assert.equal((await status()).emailVerified,true);
});