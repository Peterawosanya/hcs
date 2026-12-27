import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {makeApp} from '../api.mjs';
import {migrate} from '../db.mjs';

test('restart, isolated customer access, sandbox consent and logout',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'heritage-pg-test-'));
  const origin='http://localhost:4190';
  const secret=randomBytes(32).toString('hex');
  let db,api;
  const sandbox={lookup:async a=>{assert.equal(a.number,'00000000001');return 'verified'},
    begin:async()=>({id:'fixture'}),simulate:async()=>{},finish:async()=> 'matched'};
  async function start(){
    db=new PGlite(dir);
    await migrate(db);
    api=await makeApp({db,board:true,sandbox,origin,secret});
  }
  async function stop(){await api.close();await db.close()}
  await start();
  t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true})});
  const send=(path,payload,cookie='')=>api.inject({url:'/api/'+path,method:payload?'POST':'GET',
    headers:{origin,host:'localhost:4190',cookie},payload});
  async function register(n){
    const signup=await send('auth/start',{kind:'signup',phone:'0800000000'+n,email:'sample'+n+'@example.test'});
    const {token,test}=signup.json();
    const res=await send('auth/finish',{token,...test,pin:'724936'});
    return res.headers['set-cookie'].split(';')[0];
  }
  const first=await register(1);
  const second=await register(2);
  assert.equal((await send('account/sandbox',{method:'bvn',consent:false},first)).statusCode,400);
  assert.equal((await send('account/sandbox',{method:'nin',consent:true},first)).json().status,'matched');
  await stop();await start();
  const a=(await send('account',undefined,first)).json();
  assert.equal(a.phone,'0001');
  assert.equal(a.checks[0].status,'matched');
  assert.deepEqual((await send('account',undefined,second)).json().checks,[]);
  await send('account/revoke',{kind:'session',id:a.sid},second);
  assert.equal((await send('account',undefined,first)).statusCode,200);
  await send('auth/logout',{},first);
  assert.equal((await send('account',undefined,first)).statusCode,401);
});