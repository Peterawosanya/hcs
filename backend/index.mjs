import {servePlatform} from './web.mjs';
import {createService} from './service.mjs';

export async function start(env=process.env){
  const app=await createService(env);
  await servePlatform(app);
  await app.listen({host:'0.0.0.0',port:Number(env.PORT||3000)});
  return app;
}
if(import.meta.main){
  const app=await start();
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close()});
}