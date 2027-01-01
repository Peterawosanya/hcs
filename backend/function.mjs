import {readiness} from './runtime.mjs';
import {createService} from './service.mjs';
import {randomBytes} from 'node:crypto';

function diagnosticPage(request,env,url){
  const origin='https://hcs-git-dev-execution-09-11-petersanyas-projects.vercel.app';
  if(request.method!=='GET'||env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='dev/execution-09-11'||
    env.HCS_ENABLE_PLATFORM!=='no'||url.origin!==origin||env.HCS_ORIGIN!==origin||
    !/^[a-f0-9]{64}$/.test(env.HCS_READINESS_TOKEN||''))
    return Response.json({error:'Not found'},{status:404,headers:{'cache-control':'private, no-store'}});
  const nonce=randomBytes(18).toString('base64');
  const testEnabled=env.HCS_ALLOW_SYNTHETIC_TEST==='yes';
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Heritage private diagnostics</title></head><body>
<h1>Heritage private diagnostics</h1>
<p>Development preview only. Live onboarding is disabled. No external delivery or identity calls.</p>
<label for="token">Temporary readiness token</label>
<input id="token" type="password" autocomplete="off" spellcheck="false" maxlength="64">
<p><button id="ready" type="button">Check database readiness</button></p>
<p><button id="test" type="button" disabled>Run rollback-only synthetic onboarding</button></p>
<p id="mode">${testEnabled?'Synthetic opt-in is on; readiness must pass first.':'Synthetic opt-in is off.'}</p>
<pre id="result" role="status" aria-live="polite">No test run.</pre>
<script nonce="${nonce}">
'use strict';
const token=document.getElementById('token'),ready=document.getElementById('ready'),test=document.getElementById('test'),result=document.getElementById('result');
let passed=false;
const allowed=${testEnabled?'true':'false'};
token.addEventListener('input',()=>{passed=false;test.disabled=true});
async function run(synthetic){
  if(synthetic&&(!allowed||!passed))return;
  const key=token.value;
  if(!/^[a-f0-9]{64}$/.test(key)){result.textContent='Enter the private 64-character token.';return}
  ready.disabled=true;test.disabled=true;result.textContent='Running…';
  try{
    const res=await fetch(synthetic?'/api/internal/onboarding-test':'/api/internal/readiness',{
      method:synthetic?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',
      headers:{Authorization:'Bearer '+key}
    });
    const data=await res.json();
    if(synthetic){
      const ok=res.status===200&&data.synthetic==='passed'&&data.rolledBack===true&&data.onboarding===false;
      result.textContent='HTTP '+res.status+' | synthetic: '+(ok?'passed; rolledBack: true; onboarding: false':'not passed');
      passed=false;token.value='';
    }else{
      passed=res.status===200&&data.database==='ready'&&data.onboarding===false;
      result.textContent='HTTP '+res.status+' | database: '+(passed?'ready; onboarding: false':'not ready');
    }
  }catch{passed=false;result.textContent='Request failed; no success recorded.'}
  finally{ready.disabled=false;test.disabled=!(allowed&&passed)}
}
ready.addEventListener('click',()=>run(false));test.addEventListener('click',()=>run(true));
</script></body></html>`,{headers:{
    'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff',
    'x-robots-tag':'noindex, nofollow','referrer-policy':'no-referrer',
    'content-security-policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'"
  }});
}


function unavailable(status=503){
  return Response.json({error:'Onboarding is unavailable. Please try again later.'},{status,headers:{'cache-control':'no-store'}});
}

export function gateway(env,build=createService){
  let ready;
  return async request=>{
    const url=new URL(request.url);
    const route=url.pathname==='/api/heritage'?url.searchParams.get('route'):url.pathname.slice(5);
    if(!url.pathname.startsWith('/api/')||!route||!/^[a-z-]+(?:\/[a-z-]+)*$/.test(route))return unavailable(404);
    if(!['GET','POST'].includes(request.method))return unavailable(405);
    if(route==='internal/diagnostics')return diagnosticPage(request,env,url);
    if(route==='internal/readiness'||route==='internal/onboarding-test')return readiness(request,env);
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
