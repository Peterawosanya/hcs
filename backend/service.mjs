import {delivery} from './delivery.mjs';
import {bytid} from './identity.mjs';
import {connectRuntime} from './runtime.mjs';
import {makeApp} from './api.mjs';

export async function createService(env=process.env){
  if(env.HCS_ENABLE_PLATFORM!=='yes')throw Error('Connected service disabled. Complete deployment review before enabling.');
  const origin=env.HCS_ORIGIN;
  const deliver=delivery(env);
  if(new URL(origin).origin!==origin||new URL(origin).protocol!=='https:')throw Error('Set HCS_ORIGIN to an HTTPS origin');
  const provider=env.BYTID_LIVE_KEY?bytid(env.BYTID_LIVE_KEY):null;
  const db=await connectRuntime(env);
  try{
    const app=await makeApp({db,origin,secret:env.HCS_MASTER_KEY,deliver,operations:{provider}});
    app.addHook('onClose',()=>db.close());
    return app;
  }catch(error){await db.close();throw error}
}