import {postgres} from './db.mjs';
import {makeApp} from './api.mjs';

export async function start(env=process.env){
  const origin=env.HCS_ORIGIN;
  if(!env.OTP_RELAY_URL || !env.OTP_RELAY_TOKEN || new URL(env.OTP_RELAY_URL).protocol!=='https:')
    throw Error('Configure an HTTPS delivery relay and token before starting the API');
  const db=postgres(env.DATABASE_URL,env.PG_CA);
  const deliver=async payload=>{
    const response=await fetch(env.OTP_RELAY_URL,{
      method:'POST',headers:{Authorization:'Bearer '+env.OTP_RELAY_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)throw Error('Delivery failed');
  };
  const app=await makeApp({db,origin,secret:env.HCS_MASTER_KEY,deliver});
  app.addHook('onClose',()=>db.close());
  await app.listen({host:'0.0.0.0',port:Number(env.PORT||3000)});
  return app;
}
if(import.meta.main)await start();