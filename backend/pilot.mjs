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
  const db=new PGlite(join(homedir(),'.heritage-passkey-pilot'));
  await pilotDatabase(db);
  const origin='http://localhost:4191';
  const app=await makeApp({db,origin,secret:randomBytes(32).toString('hex'),board:true,pilot:true});
  await app.register(serve,{root:fileURLToPath(new URL('../pilot.local',import.meta.url))});
  app.addHook('onClose',()=>db.close());
  await app.listen({host:'127.0.0.1',port:4191});
  console.log('Local passkey pilot at '+origin);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});
}