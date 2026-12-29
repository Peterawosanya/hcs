import serve from '@fastify/static';
import {fileURLToPath} from 'node:url';
export async function servePlatform(app){
  await app.register(serve,{root:fileURLToPath(new URL('../platform.local',import.meta.url))});
  app.setNotFoundHandler((req,res)=>req.method==='GET'&&['/login','/signup','/recover','/app','/admin'].includes(req.url.split('?')[0])?
    res.sendFile('index.html'):res.code(404).send({error:'Not found'}));
}