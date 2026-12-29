import {PGlite} from '@electric-sql/pglite';
import {randomBytes} from 'node:crypto';
import {randomUUID} from 'node:crypto';
import {vault} from './security.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {servePlatform} from './web.mjs';
import {makeApp} from './api.mjs';
import {migrate} from './db.mjs';


if(process.env.NODE_ENV==='production'||process.env.VERCEL)throw Error('Local walkthrough only');
const directory=join(homedir(),'.heritage-integration');
await mkdir(directory,{recursive:true,mode:0o700});
const keyFile=join(directory,'test-secret');
try{await writeFile(keyFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}
catch(error){if(error.code!=='EEXIST')throw error}
const db=new PGlite(join(directory,'pg'));
await migrate(db);
const origin='http://localhost:4193';
const secret=await readFile(keyFile,'utf8');
const {hash,seal,pinHash}=vault(secret);
const id=randomUUID(),phone='+2348000009999',email='reviewer@example.test';
await db.query(`INSERT INTO hcs_users(id,phone_key,email_key,contact,pin_hash,role,credit_access)
  VALUES($1,$2,$3,$4,$5,'reviewer',true) ON CONFLICT DO NOTHING`,
  [id,hash('phone',phone),hash('email',email),seal({phone,email},id),await pinHash('local-reviewer-only')]);
const provider=async(id,body,row)=>id?
  {id,reference:row.reference,environment:'test',status:'completed',outcome:'verified',id_type:row.method,
    verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}},liveness:{status:'passed'}}:
  {id:randomUUID(),reference:body.reference,expires_at:new Date(Date.now()+3600000).toISOString()};
const app=await makeApp({db,origin,secret,board:true,operations:{synthetic:true,provider}});
await servePlatform(app);
app.addHook('onClose',()=>db.close());
await app.listen({host:'127.0.0.1',port:4193});
console.log('Local synthetic review at '+origin+'/signup');
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});