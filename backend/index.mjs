import {delivery} from './delivery.mjs';
import {bytid} from './identity.mjs';
import {servePlatform} from './web.mjs';
import {postgres} from './db.mjs';
import {makeApp} from './api.mjs';

export async function start(env=process.env){
  if(env.HCS_ENABLE_PLATFORM!=='yes')throw Error('Connected service disabled. Complete deployment review before enabling.');
  const origin=env.HCS_ORIGIN;
  const deliver=delivery(env);
  if(new URL(origin).origin!==origin||new URL(origin).protocol!=='https:')throw Error('Set HCS_ORIGIN to an HTTPS origin');
  const provider=env.BYTID_LIVE_KEY?bytid(env.BYTID_LIVE_KEY):null;
  const db=postgres(env.DATABASE_URL,env.PG_CA);

  await db.query('SELECT owner FROM hcs_profiles LIMIT 0');
  const app=await makeApp({db,origin,secret:env.HCS_MASTER_KEY,deliver,operations:{provider}});
  await servePlatform(app);
  app.addHook('onClose',()=>db.close());
  await app.listen({host:'0.0.0.0',port:Number(env.PORT||3000)});
  return app;
}
if(import.meta.main){
  const app=await start();
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close()});
}