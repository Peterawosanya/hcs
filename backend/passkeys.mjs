import {randomUUID} from 'node:crypto';
import {generateAuthenticationOptions,generateRegistrationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {one,fail,audit} from './api.mjs';

export function passkeys(app,{origin,rpID,db,current,store,hash,open,issue,setSession,limit,pilot=false}){
  app.post('/api/passkeys/options',async req=>{
    const {kind}=req.body;
    if(![pilot?'create':'enroll','authenticate'].includes(kind))fail();
    const profile=kind==='create'?randomUUID():undefined;
    const user=kind==='enroll'?await current(req):null;
    if(user && Date.now()-new Date(user.created).getTime()>300000)fail(403,'Sign in again before adding a passkey.');
    const options=(profile||user)?await generateRegistrationOptions({
      rpName:'Heritage Credit Solutions',rpID,userID:Buffer.from(profile||user.id),
      userName:profile?'Heritage Pilot '+profile.slice(0,8):'Heritage '+user.id.slice(0,8),
      authenticatorSelection:{residentKey:'required',userVerification:'required'},
      excludeCredentials:profile?[]:(await db.query('SELECT credential AS id FROM hcs_passkeys WHERE owner=$1',[user.id])).rows
    }):await generateAuthenticationOptions({rpID,userVerification:'required'});
    const token=await store(kind,{challenge:options.challenge,sid:user?.sid,profile});
    return {options,token};
  });
  app.post('/api/passkeys/verify',async(req,reply)=>{
    const {token,response}=req.body;
    if(typeof token!=='string'||typeof response?.id!=='string')fail();
    const challenge=await one(db,`DELETE FROM hcs_challenges WHERE token=$1 AND kind IN ($2,'authenticate')
      AND expires>now() RETURNING kind,payload`,[hash('challenge',token),pilot?'create':'enroll']);
    if(!challenge)fail(401,'Start the passkey check again.');
    const {challenge:expectedChallenge,sid,profile}=open(challenge.payload,token);
    const opts={expectedChallenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,response};
    if(challenge.kind!=='authenticate'){
      const user=pilot?{id:profile}:await current(req);
      if(!pilot && user.sid!==sid)fail(403);
      const result=await verifyRegistrationResponse(opts).catch(()=>null);
      if(!result?.verified)fail(401,'Passkey registration failed.');
      const {id,publicKey,counter}=result.registrationInfo.credential;
      await db.transaction(async tx=>{
        if(pilot)await tx.query('INSERT INTO hcs_users(id) VALUES($1)',[profile]);
        else await tx.query('SELECT id FROM hcs_users WHERE id=$1 FOR UPDATE',[user.id]);
        if(!pilot && !await one(tx,'SELECT id FROM hcs_sessions WHERE id=$1 AND owner=$2 AND expires>now()',[sid,user.id]))fail(401);
        await tx.query('INSERT INTO hcs_passkeys(credential,owner,public_key,counter) VALUES ($1,$2,$3,$4)',
          [id,user.id,Buffer.from(publicKey).toString('base64url'),counter]);
        await audit(tx,user.id,'passkey.enrolled');
      });
      return {ok:true};
    }
    await limit('assertion'+response.id,15);
    const key=await one(db,'SELECT * FROM hcs_passkeys WHERE credential=$1',[response.id]);
    if(!key)fail(401,'Passkey unavailable.');
    const credential={id:key.credential,publicKey:new Uint8Array(Buffer.from(key.public_key,'base64url')),counter:Number(key.counter)};
    const assertion=await verifyAuthenticationResponse({...opts,credential}).catch(()=>null);
    if(!assertion?.verified || (response.response?.userHandle && Buffer.from(response.response.userHandle,'base64url').toString()!==key.owner))
      fail(401,'Passkey verification failed.');
    const session=await db.transaction(async tx=>{
      await tx.query('SELECT id FROM hcs_users WHERE id=$1 FOR UPDATE',[key.owner]);
      if(!await one(tx,'UPDATE hcs_passkeys SET counter=$1 WHERE credential=$2 AND counter=$3 RETURNING owner',
        [assertion.authenticationInfo.newCounter,key.credential,key.counter]))fail(401);
      return issue(tx,req,key.owner);
    });
    return setSession(reply,session);
  });
}