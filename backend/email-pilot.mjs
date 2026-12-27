import {randomUUID,randomInt,timingSafeEqual} from 'node:crypto';
import {one,fail} from './api.mjs';

export async function pilotEmail(app,{db,hash,pinHash,verify,limit,current,issue,setSession,mail}){
  await db.exec(`CREATE TABLE IF NOT EXISTS pilot_email(
    owner uuid PRIMARY KEY REFERENCES hcs_users ON DELETE CASCADE,
    verified boolean DEFAULT false, code text, expires timestamptz, tries int DEFAULT 0);
    UPDATE pilot_email SET code=NULL WHERE code IS NOT NULL`);
  const emailKey=input=>{
    const address=typeof input==='string'?input.trim().toLowerCase():'';
    if(address.length>254||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(address))fail(400,'Enter a valid email address.');
    return {address,key:hash('pilot-email',address)};
  };
  app.post('/api/pilot/password',async(req,reply)=>{
    const {email,password,register}=req.body;
    const {key}=emailKey(email);
    if(typeof register!=='boolean'||typeof password!=='string'||[...password].length<15||password.length>256)
      fail(400,'Use a password of 15 to 256 characters.');
    await limit('password:'+key,8);
    await limit('password-global',35);
    const user=await one(db,'SELECT id,pin_hash FROM hcs_users WHERE email_key=$1',[key]);
    if(register){
      const digest=await pinHash(password);
      const id=randomUUID();
      await db.transaction(async tx=>{
        const created=await one(tx,'INSERT INTO hcs_users(id,email_key,pin_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[id,key,digest]);
        if(!created)fail(409,'Could not create profile. Try signing in.');
        await tx.query('INSERT INTO pilot_email(owner) VALUES($1)',[id]);
      });
      return {ok:true};
    }
    if(!await verify(password,user?.pin_hash)||!user)fail(401,'Check your email and password.');
    return setSession(reply,await db.transaction(tx=>issue(tx,req,user.id)));
  });
  app.post('/api/pilot/send',async req=>{
    const user=await current(req);
    if(!mail)fail(503,'Email delivery has not been configured.');
    const {address,key}=emailKey(req.body.email);
    await limit('send:'+user.id,3);
    await limit('send-global',6);
    const code=String(randomInt(100000,1000000));
    const digest=hash('pilot-code',user.id+code);
    const saved=await one(db,`UPDATE pilot_email SET code=$1,expires=now()+interval '5 minutes',tries=0
      WHERE owner=$2 AND NOT verified AND owner IN (SELECT id FROM hcs_users WHERE email_key=$3) RETURNING owner`,[digest,user.id,key]);
    if(!saved)fail(400,'Use your sign-in email.');
    try{await mail(address,code)}catch{
      await db.query('UPDATE pilot_email SET code=NULL WHERE owner=$1 AND code=$2',[user.id,digest]);
      fail(502,'Delivery failed. Check your sender settings.');
    }
    return {ok:true};
  });
  app.post('/api/pilot/confirm',async req=>{
    const user=await current(req);
    const {code}=req.body;
    if(typeof code!=='string'||!/^\d{6}$/.test(code))fail();
    const row=await one(db,`UPDATE pilot_email SET tries=tries+1 WHERE owner=$1 AND code IS NOT NULL
      AND expires>now() AND tries<5 AND NOT verified RETURNING code`,[user.id]);
    if(!row||!timingSafeEqual(Buffer.from(row.code),Buffer.from(hash('pilot-code',user.id+code))))fail(400,'Invalid or expired code.');
    if(!await one(db,'UPDATE pilot_email SET verified=true,code=NULL WHERE owner=$1 AND code=$2 RETURNING owner',[user.id,row.code]))fail();
    return {ok:true};
  });
  return async id=>{
    const row=await one(db,'SELECT verified FROM pilot_email WHERE owner=$1',[id]);
    return {password:!!row,emailVerified:!!row?.verified,delivery:mail?.ready?await mail.ready():!!mail};
  };
}