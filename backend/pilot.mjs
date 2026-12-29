import {creditProvider} from './credit.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {bytid} from './identity.mjs';
import {PGlite} from '@electric-sql/pglite';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
import {join} from 'node:path';
import serve from '@fastify/static';
import {makeApp} from './api.mjs';
import {migrate} from './db.mjs';

export async function pilotDatabase(db){
  await migrate(db);
  // Only this standalone database supports profiles with no contact or PIN.
  await db.exec(`ALTER TABLE hcs_users ALTER COLUMN phone_key DROP NOT NULL,
    ALTER COLUMN email_key DROP NOT NULL, ALTER COLUMN contact DROP NOT NULL,
    ALTER COLUMN pin_hash DROP NOT NULL;
    DELETE FROM hcs_challenges;
    DELETE FROM hcs_sessions;
    DELETE FROM hcs_limits;`);
}

if(import.meta.main){
  if(process.env.NODE_ENV==='production'||process.env.VERCEL)throw Error('Local use only');
  const live=process.argv.includes('--identity');
  let identity,credit;
  if(live){
    const key=parseEnv(await readFile(join(homedir(),'.heritage-bytid.env'),'utf8')).BYTID_LIVE_KEY;
    identity=bytid(key);
    credit=creditProvider(key);
    // Verify credentials without creating a KYC request or exposing wallet details.
    const response=await fetch('https://api.bytid.com/v1/balance',{
      headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(15000)
    });
    if(!response.ok||(await response.json()).success!==true)throw Error('BytID preflight failed (HTTP '+response.status+')');
    console.log('BytID authenticated. No identity check started.');
  }
  const path=join(homedir(),live?'.heritage-identity-secret':'.heritage-passkey-secret');
  try{await writeFile(path,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}
  catch(error){if(error.code!=='EEXIST')throw error}
  const secret=await readFile(path,'utf8');
  const db=new PGlite(join(homedir(),live?'.heritage-identity-pilot':'.heritage-passkey-pilot'));
  await pilotDatabase(db);
  const port=live?4192:4191;
  const origin='http://localhost:'+port;
  const mailSettings=async()=>{
    try{return parseEnv(await readFile(join(homedir(),'.heritage-mail.env'),'utf8'))}
    catch(error){if(error.code==='ENOENT')return {};throw error}
  };
  const mail=async(address,code)=>{
    const {RESEND_API_KEY:key}=await mailSettings();
    if(!key?.startsWith('re_'))throw Error('Missing sender');
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({from:'Heritage Pilot <onboarding@resend.dev>',to:[address],
        subject:'Verify your Heritage pilot email',
        text:'Your Heritage verification code is '+code+'. It expires in five minutes. Never share this code.'})
    });
    if(!response.ok||!(await response.json()).id)throw Error('Email rejected');
  };
  mail.ready=async()=>!!(await mailSettings()).RESEND_API_KEY?.startsWith('re_');
  const app=await makeApp({db,origin,secret,mail,board:true,pilot:true,identity,credit});
  await app.register(serve,{root:fileURLToPath(new URL(live?'../identity.local':'../pilot.local',import.meta.url))});
  app.addHook('onClose',()=>db.close());
  await app.listen({host:'127.0.0.1',port});
  console.log('Local passkey pilot at '+origin);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});
}