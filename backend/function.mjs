import {readiness} from './runtime.mjs';
import {createService} from './service.mjs';

function unavailable(status=503){
  return Response.json({error:'Onboarding is unavailable. Please try again later.'},{status,headers:{'cache-control':'no-store'}});
}

export function gateway(env,build=createService){
  let ready;
  return async request=>{
    if(['dev/execution-12-isolated-pilot','dev/execution-13-functional-pilot'].includes(env.VERCEL_GIT_COMMIT_REF))return unavailable();
    const url=new URL(request.url);
    const route=url.pathname==='/api/heritage'?url.searchParams.get('route'):url.pathname.slice(5);
    if(!url.pathname.startsWith('/api/')||!route||!/^[a-z-]+(?:\/[a-z-]+)*$/.test(route))return unavailable(404);
    if(!['GET','POST'].includes(request.method))return unavailable(405);
    if(route==='internal/readiness'||route==='internal/onboarding-test')return readiness(request,env);
    if(route==='health'&&request.method==='GET'&&env.HCS_ENABLE_PLATFORM==='no')
      return Response.json({error:'Registration is closed.',code:'PLATFORM_CLOSED'},{status:503,headers:{'cache-control':'no-store'}});
    if(env.VERCEL_GIT_COMMIT_REF==='staging'||env.HCS_ENABLE_PLATFORM!=='yes'||!env.BYTID_LIVE_KEY||
      env.HCS_ORIGIN!==url.origin)return unavailable();
    const headers=Object.fromEntries(['cookie','origin','content-type','user-agent'].flatMap(k=>
      request.headers.has(k)?[[k,request.headers.get(k)]]:[]));
    if(request.method==='POST'&&headers.origin!==env.HCS_ORIGIN)return unavailable(403);
    try{
      const payload=request.method==='POST'?Buffer.from(await request.arrayBuffer()):undefined;
      if(payload&&payload.length>32768)return unavailable(413);
      ready??=build(env).catch(err=>{ready=undefined;throw err});
      const app=await ready;
      const response=await app.inject({method:request.method,url:'/api/'+route,headers,payload});
      const result=new Headers({'cache-control':'private, no-store','content-type':'application/json; charset=utf-8','x-content-type-options':'nosniff'});
      for(const cookie of [response.headers['set-cookie']].flat())if(cookie)result.append('set-cookie',cookie);
      return new Response(response.rawPayload,{status:response.statusCode,headers:result});
    }catch{return unavailable()}
  };
}
