import {PGlite} from '@electric-sql/pglite';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import serve from '@fastify/static';
import {makeApp} from './api.mjs';
import {migrate} from './db.mjs';
import {createSandbox} from '../server/bytid.mjs';

if(process.env.NODE_ENV==='production'||process.env.VERCEL)throw Error('Local walkthrough only');
const directory=join(homedir(),'.heritage-board');
await mkdir(directory,{recursive:true,mode:0o700});
const keyFile=join(directory,'test-secret');
try{await writeFile(keyFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}
catch(error){if(error.code!=='EEXIST')throw error}
const db=new PGlite(join(directory,'pg'));
await migrate(db);
const origin='http://localhost:4190';
const sandbox=process.env.BYTID_SANDBOX_KEY?createSandbox({key:process.env.BYTID_SANDBOX_KEY}):null;
const app=await makeApp({db,origin,secret:await readFile(keyFile,'utf8'),board:true,sandbox});
await app.register(serve,{root:fileURLToPath(new URL('../auth.local',import.meta.url))});
app.setNotFoundHandler((req,res)=>req.method==='GET'&&!req.url.startsWith('/api/')?
  res.sendFile('index.html'):res.code(404).send({error:'Not found'}));
app.addHook('onClose',()=>db.close());
await app.listen({host:'127.0.0.1',port:4190});
console.log('Local Board walkthrough at '+origin+'/signup');
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});