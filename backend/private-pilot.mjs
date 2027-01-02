import {randomUUID,timingSafeEqual} from 'node:crypto';
import {sandboxChecks} from './functional.mjs';
import {makeApp} from './api.mjs';
import {connectRuntime,runtimeUrl} from './runtime.mjs';
import {servePlatform} from './web.mjs';

const hex=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
function config(env){
  const origin=new URL(env.HCS_ORIGIN);
  const sandbox=env.HCS_PRIVATE_PILOT==='sandbox';
  const allowed=new Set(sandbox?['BYTID_SANDBOX_KEY','HCS_SANDBOX_BVN','HCS_SANDBOX_NIN']:[]);
  if(env.HCS_ENABLE_PLATFORM!=='no'||env.HCS_ENABLE_TERMII!=='no'||(!sandbox&&env.HCS_PRIVATE_PILOT!=='synthetic')||
    env.VERCEL||env.VERCEL_ENV||origin.origin!==env.HCS_ORIGIN||origin.protocol!=='https:'||
    !hex(env.HCS_MASTER_KEY)||!/^[a-f0-9-]{36}$/.test(env.HCS_PILOT_DATABASE_ID||'')||
    Object.keys(env).some(k=>env[k]&&!allowed.has(k)&&/(HCS_OTP_TEST_DESTINATIONS|HCS_SANDBOX_|BYTID|TERMII_API|RESEND|OTP_RELAY|SUPABASE|HCS_FROM_EMAIL|HCS_READINESS_TOKEN|HCS_ALLOW_SYNTHETIC_TEST|PGUSER|PGHOST|PGDATABASE)/i.test(k)))
    throw Error('Invalid private pilot configuration');
  runtimeUrl({...env,HCS_ENABLE_PLATFORM:'yes'});
  const users=JSON.parse(env.HCS_PILOT_USERS);
  if(!users||Array.isArray(users)||typeof users!=='object'||!Object.keys(users).length||
    Object.entries(users).some(([id,v])=>!/^\d{4}$/.test(id)||!hex(v))||
    new Set([env.HCS_MASTER_KEY,...Object.values(users)]).size!==Object.keys(users).length+1)
    throw Error('Unique pilot credentials required');
  return async function gate(req,reply){
    reply.header('Cache-Control','no-store').header('X-Robots-Tag','noindex, nofollow');
    if(req.headers.host!==origin.host||req.headers['x-forwarded-proto']!=='https')
      return reply.code(403).send({error:'Private origin required'});
    const header=req.headers.authorization||'';
    const match=header.startsWith('Basic ')?/^(\d{4}):([a-f0-9]{64})$/.exec(Buffer.from(header.slice(6),'base64').toString()):null;
    const id=match?.[1];
    if(!id||!Object.hasOwn(users,id)||!timingSafeEqual(Buffer.from(match[2]),Buffer.from(users[id])))
      return reply.header('WWW-Authenticate','Basic realm="Heritage private test"').code(401).send({error:'Invitation required'});
    req.fixture={mode:env.HCS_PRIVATE_PILOT,name:'Test Customer '+id,phone:'+234800000'+id,email:'pilot'+id+'@example.test'};
  };
}

async function simulate(id,body,row){
  if(!id)return {id:randomUUID(),reference:body.reference,expires_at:new Date(Date.now()+300000).toISOString()};
  return {id,reference:row.reference,environment:'test',status:'completed',outcome:'verified',id_type:row.method,
    verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}},liveness:{status:'passed'}};
}

export async function privatePilot(env,connect=connectRuntime,root,request){
  const privateGate=config(env);
  const checks=env.HCS_PRIVATE_PILOT==='sandbox'?sandboxChecks(env,request):null;
  const db=await connect(env);
  try{
    const result=await db.query(checks?'SELECT id FROM public.hcs_functional_pilot':'SELECT id FROM public.hcs_private_pilot');
    if(result.rows.length!==1||result.rows[0].id!==env.HCS_PILOT_DATABASE_ID)throw Error('Wrong pilot database');
    const app=await makeApp({db,secret:env.HCS_MASTER_KEY,origin:env.HCS_ORIGIN,
      operations:checks?{checks,privateGate}:{synthetic:true,provider:simulate,privateGate}});
    await servePlatform(app,root);
    app.addHook('onClose',()=>db.close());
    return app;
  }catch(error){await db.close();throw error}
}
if(import.meta.main){
  try{
    const app=await privatePilot(process.env);
    await app.listen({host:'0.0.0.0',port:Number(process.env.PORT||3000)});
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close()});
  }catch{console.error('Private pilot unavailable. Check isolation and server configuration.');process.exitCode=1}
}