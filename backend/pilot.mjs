import {readFile} from 'node:fs/promises';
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
  let identity;
  if(live){
    const key=parseEnv(await readFile(join(homedir(),'.heritage-bytid.env'),'utf8')).BYTID_LIVE_KEY;
    identity=bytid(key);
    // Verify credentials without creating a KYC request or exposing wallet details.
    const response=await fetch('https://api.bytid.com/v1/balance',{
      headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(15000)
    });
    if(!response.ok||(await response.json()).success!==true)throw Error('BytID preflight failed (HTTP '+response.status+')');
    console.log('BytID authenticated. No identity check started.');
  }
  const db=new PGlite(join(homedir(),live?'.heritage-identity-pilot':'.heritage-passkey-pilot'));
  await pilotDatabase(db);
  const port=live?4192:4191;
  const origin='http://localhost:'+port;
  const app=await makeApp({db,origin,secret:randomBytes(32).toString('hex'),board:true,pilot:true,identity});
  await app.register(serve,{root:fileURLToPath(new URL(live?'../identity.local':'../pilot.local',import.meta.url))});
  app.addHook('onClose',()=>db.close());
  await app.listen({host:'127.0.0.1',port});
  console.log('Local passkey pilot at '+origin);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});
}