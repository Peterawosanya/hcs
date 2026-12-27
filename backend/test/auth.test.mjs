import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {makeApp} from '../api.mjs';
import {migrate} from '../db.mjs';
import {randomBytes} from 'node:crypto';

const origin='https://app.example.test';
const phone='08000000011',email='fixture@example.test',pin='624197';
const secret=randomBytes(32).toString('hex');

test('database and authentication',async t=>{
  const db=new PGlite();
  await migrate(db);await migrate(db);
  let codes;
  const app=await makeApp({origin,secret,db,deliver:async data=>{codes={sms:data.sms,mail:data.mail}}});
  t.after(async()=>{await app.close();await db.close()});
  const send=(path,payload,cookie='',source=origin)=>app.inject({method:payload?'POST':'GET',url:'/api/'+path,
    headers:{origin:source,cookie},payload});
  async function begin(kind){
    const res=await send('auth/start',{kind,phone,email,pin});
    assert.equal(res.statusCode,200,res.body);
    assert.ok(!res.json().test);
    const {token}=res.json();
    return {token,...codes,pin};
  }
  let session;
  await t.test('reject wrong origin, untrusted sessions and live sandbox',async()=>{
    assert.equal((await send('auth/start',{kind:'signup',phone,email},'','https://other.example')).statusCode,403);
    assert.equal((await send('account')).statusCode,401);
    assert.equal((await send('account/sandbox',{})).statusCode,404);
  });
  await t.test('both codes, PIN policy, secure cookie and one-time use',async()=>{
    const challenge=await begin('signup');
    assert.equal((await send('auth/finish',{...challenge,mail:'wrong'})).statusCode,401);
    assert.equal((await send('auth/finish',{...challenge,pin:'111111'})).statusCode,400);
    const res=await send('auth/finish',challenge);
    assert.equal(res.statusCode,200,res.body);
    const cookie=res.headers['set-cookie'];
    assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Strict/);
    session=cookie.split(';')[0];
    assert.equal((await send('auth/finish',challenge)).statusCode,401);
    const data=await send('account',undefined,session);
    assert.equal(data.json().phone,'0011');
    assert.equal(data.json().role,'customer');
    const stored=JSON.stringify((await db.query('SELECT * FROM hcs_users')).rows);
    assert.ok(!stored.includes(email)&&!stored.includes('+2348000000011'));
  });
  await t.test('staff access enforced, passkey challenge consumed even on bad assertion',async()=>{
    assert.equal((await send('staff/audit',undefined,session)).statusCode,403);
    assert.equal((await send('passkeys/options',{kind:'enroll'})).statusCode,401);
    const options=await send('passkeys/options',{kind:'enroll'},session);
    assert.equal(options.json().options.rp.id,'app.example.test');
    assert.equal((await send('passkeys/verify',{token:options.json().token,response:{id:'invalid'}},session)).statusCode,401);
    await db.query("UPDATE hcs_users SET role='reviewer'");
    assert.equal((await send('staff/audit',undefined,session)).statusCode,200);
    await db.query("UPDATE hcs_users SET role='customer'");
  });
  await t.test('PIN and OTP login, second session and remote revocation',async()=>{
    assert.equal((await send('auth/start',{kind:'login',phone,pin:'000001'})).statusCode,401);
    const result=await send('auth/finish',await begin('login'));
    const other=result.headers['set-cookie'].split(';')[0];
    const account=(await send('account',undefined,other)).json();
    assert.equal(account.sessions.length,2);
    await send('account/revoke',{kind:'session',id:account.sid},session);
    assert.equal((await send('account',undefined,other)).statusCode,401);
  });
  await t.test('recovery invalidates old sessions and outstanding login codes',async()=>{
    const login=await begin('login');
    const reset=await begin('recover');
    assert.equal((await send('auth/finish',{...reset,pin:'829345'})).json().reset,true);
    assert.equal((await send('account',undefined,session)).statusCode,401);
    assert.equal((await send('auth/finish',login)).statusCode,401);
    assert.equal((await send('auth/start',{kind:'login',phone,pin})).statusCode,401);
    assert.equal((await send('auth/start',{kind:'login',phone,pin})).statusCode,429);
  });
  await t.test('expired and exhausted codes fail closed',async()=>{
    const res=await send('auth/start',{kind:'signup',phone:'08000000023',email:'other@example.test'});
    const {token}=res.json();
    for(let i=0;i<5;i++)await send('auth/finish',{token,sms:'wrong'});
    assert.equal((await send('auth/finish',{token,...codes,pin})).statusCode,401);
    const more=await send('auth/start',{kind:'signup',phone:'08000000024',email:'more@example.test'});
    await db.query("UPDATE hcs_challenges SET expires=now()-interval '1 minute'");
    assert.equal((await send('auth/finish',{token:more.json().token,...codes,pin})).statusCode,401);
  });
});