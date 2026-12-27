import {tmpdir} from 'node:os';
import {join} from 'node:path';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createSandbox } from './bytid.mjs';

const scenarios = new Map([
  ['match','00000000001'], ['mismatch','00000000098'],
  ['missing','00000000000'], ['outage','00000000099'],
  ['expired','00000000001'], ['failed','00000000001'], ['hosted','00000000001']
]);
const types = {js:'text/javascript',css:'text/css',woff2:'font/woff2',jpeg:'image/jpeg',html:'text/html'};
const assets = new URL('../onboarding.local/',import.meta.url);
const minute = 60000;

export function onboardingServer({provider,staff,now=Date.now}) {
  if (!staff) throw Error('Staff code required');
  const cases = new Map();
  let active = 0;
  function expire() {
    for (const [token,row] of cases) {
      const age = now()-row.created;
      if (age >= 60*minute) cases.delete(token);
      else if (age >= 30*minute && row.status==='pending' && !row.busy) row.status='expired';
    }
  }
  const timer=setInterval(expire,minute);
  timer.unref();
  const server=createServer({requestTimeout:10000},async(req,res)=>{
    const host='127.0.0.1:'+req.socket.localPort;
    const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if (req.headers.host!==host || req.socket.localAddress!=='127.0.0.1') return json(403,{});
    const path=req.url.split('?')[0];
    if (req.method==='GET' && !path.startsWith('/api/')) {
      const name=/^\/(assets\/[\w.-]+|heritage-logo\.jpeg)$/.test(path)?path.slice(1):'index.html';
      try {
        const data=await readFile(new URL(name,assets));
        res.writeHead(200,{'Content-Type':types[name.split('.').pop()]||'application/octet-stream'});
        return res.end(data);
      } catch {return json(404,{})}
    }
    if (req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')
      return json(403,{});
    let body;
    try {
      const chunks=[];
      let size=0;
      for await(const part of req.iterator({destroyOnReturn:false})){
        size+=part.length;
        if(size>512){req.resume();return json(413,{})}
        chunks.push(part);
      }
      body=JSON.parse(Buffer.concat(chunks).toString());
      if (!body || typeof body!=='object' || Array.isArray(body)) return json(400,{});
    } catch {return json(400,{})}
    expire();
    if(path==='/api/verification/queue'){
      if(req.headers.authorization!=='Bearer '+staff) return json(403,{});
      return json(200,{cases:Array.from(cases.values(),({reference,created,method,mode,status})=>
        ({reference,created,method,mode,status})).reverse()});
    }
    if(active>=4) return json(429,{});
    const start=path==='/api/verification/start';
    let token,row;
    if(start){
      const {method,scenario,consent}=body;
      if(Object.keys(body).length!==3 || !['bvn','nin'].includes(method) || !scenarios.has(scenario) || consent!==true)
        return json(400,{});
      if(cases.size>=150) return json(429,{});
      token=randomUUID();
      row={method,number:scenarios.get(scenario),reference:randomUUID(),created:now(),consent,
        mode:scenario==='hosted'?'Hosted':'Simulated',status:'checking'};
      cases.set(token,row);
    } else if(path==='/api/verification/status'){
      token=body.token;
      row=cases.get(token);
      if(!row) return json(410,{status:'expired'});
      if(row.busy || row.status!=='pending') return json(200,{status:row.status});
    } else return json(404,{});
    row.busy=true;
    active++;
    try {
      if(start){
        const lookup=await provider.lookup({...row,reference:row.reference+'-lookup'});
        if(lookup!=='verified'){
          row.status=lookup;
          return json(200,{status:lookup});
        }
        const {id,url}=await provider.begin(row);
        row.id=id;
        if(row.mode==='Hosted'){
          row.status='pending';
          return json(200,{status:'pending',token,url});
        }
        await provider.simulate(id,['expired','failed'].includes(body.scenario)?body.scenario:'passed');
      }
      row.status=await provider.finish(row);
      return json(200,{status:row.status,token:row.status==='pending'?token:undefined});
    } catch {
      row.status='error';
      return json(502,{status:'error'});
    } finally {row.busy=false;active--}
  });
  server.on('close',()=>clearInterval(timer));
  return server;
}

if(import.meta.main){
  const staff=randomUUID();
  const provider=createSandbox({key:process.env.BYTID_SANDBOX_KEY});
  const server=onboardingServer({provider,staff});
  server.listen(4180,'127.0.0.1',async()=>{
    await writeFile(join(tmpdir(),'hcs-verification-staff.local'),staff,{mode:0o600});
    console.log('Open http://127.0.0.1:4180/signup or /admin/verifications. Staff code in %TEMP%/hcs-verification-staff.local');
  });
}
