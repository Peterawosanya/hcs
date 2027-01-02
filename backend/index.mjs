import Fastify from 'fastify';
import {servePlatform} from './web.mjs';
import {createService} from './service.mjs';

export async function customerServer(env,root){
  if(env.HCS_PRIVATE_PILOT)throw Error('Use the separate private pilot entry');
  const closed=env.HCS_ENABLE_PLATFORM==='no';
  const app=closed?Fastify({logger:false,bodyLimit:1024}):await createService(env);
  if(closed){
    app.addHook('onRequest',async(req,reply)=>{
      reply.header('Cache-Control','no-store').header('X-Content-Type-Options','nosniff')
        .header('Referrer-Policy','no-referrer')
        .header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
      if(!['GET','HEAD'].includes(req.method))return reply.code(403).send({error:'Registration is closed.'});
    });
    app.get('/api/health',(_,reply)=>reply.code(503).send({code:'PLATFORM_CLOSED',error:'Registration is closed.'}));
  }
  app.get('/healthz',async()=>({running:true}));
  try{await servePlatform(app,root);return app}
  catch(error){await app.close();throw error}
}

export async function start(env=process.env){
  const app=await customerServer(env);
  await app.listen({host:env.HCS_BIND_HOST||'127.0.0.1',port:Number(env.PORT||3000)});
  return app;
}
if(import.meta.main){
  const app=await start();
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close()});
}
