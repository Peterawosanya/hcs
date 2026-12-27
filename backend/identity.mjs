import {randomUUID} from 'node:crypto';
import {fail,one} from './api.mjs';

export function bytid(key,send=fetch){
  if(!/^uvk_live_[A-Za-z0-9_-]+$/.test(key||''))throw Error('Missing or invalid BytID live key');
  return async (id,body)=>{
    const response=await send('https://api.bytid.com/v1/kyc/requests'+(id?'/'+encodeURIComponent(id):''),{
      method:id?'GET':'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined
    });
    if(!response.ok)throw Error('Provider unavailable');
    const result=await response.json();
    if(result.success!==true||result.data?.environment!=='live')throw Error('Unexpected response');
    return result.data;
  };
}

export function outcome(data,method){
  if(data.status==='expired'||(data.status==='pending'&&Date.parse(data.expires_at)<=Date.now()))return 'expired';
  if(data.status==='pending')return 'pending';
  if(data.status!=='completed')return 'review';
  if(['face_mismatch','face_unavailable','not_found','liveness_failed','error'].includes(data.outcome))return data.outcome;
  const v=data.verification;
  return data.outcome==='verified'&&data.id_type===method&&v?.status==='verified'&&
    v.face_match?.status==='matched'&&v.face_match.liveness==='passed'&&data.liveness?.status==='passed'
    ?'verified':'review';
}

export async function identityRoutes(app,{db,current,identity,limit}){
  await db.exec(`CREATE TABLE IF NOT EXISTS pilot_identity(
    owner uuid PRIMARY KEY REFERENCES hcs_users ON DELETE CASCADE,
    method text NOT NULL, consented timestamptz NOT NULL DEFAULT now(),
    reference uuid UNIQUE NOT NULL, provider_id uuid, state text NOT NULL)`);
  const links=new Map();
  const read=owner=>one(db,'SELECT * FROM pilot_identity WHERE owner=$1',[owner]);
  function view(row){
    if(!row)return {state:'ready'};
    const {state,method,reference}=row;
    return {state,method,url:state==='pending'?links.get(reference):undefined};
  }
  app.post('/api/identity/start',async req=>{
    const user=await current(req);
    const {method,consent}=req.body;
    if(consent!==true||!['bvn','nin'].includes(method))fail();
    if(Date.now()-new Date(user.created).getTime()>300000)fail(403,'Sign out and back in to start a check.');
    await limit('live-start',3);
    const reference=randomUUID();
    const row=await one(db,`INSERT INTO pilot_identity(owner,method,reference,state)
      VALUES($1,$2,$3,'starting') ON CONFLICT DO NOTHING RETURNING *`,[user.id,method,reference]);
    if(!row)fail(409,'A check already exists. Refresh its status.');
    try{
      const data=await identity(null,{reference,id_types:[method]});
      const url=new URL(data.url);
      if(data.reference!==reference||data.status!=='pending'||!/^([a-f0-9]{8}-([a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(data.id)||
        !['https://verify.elasto.ng','https://verify.bytid.com'].includes(url.origin)||url.username||url.password||
        url.pathname!=='/kyc/'+data.id||!url.hash)throw Error('Unexpected link');
      const saved=await one(db,"UPDATE pilot_identity SET provider_id=$1,state='pending' WHERE reference=$2 RETURNING *",[data.id,reference]);
      if(!saved)throw Error('Profile removed');
      links.set(reference,url.href);
      return view(saved);
    }catch{
      await db.query("UPDATE pilot_identity SET state='review' WHERE reference=$1",[reference]);
      fail(502,'Could not confirm creation. Check the BytID dashboard before retrying.');
    }
  });
  app.post('/api/identity/status',async req=>{
    const user=await current(req);
    const row=await read(user.id);
    if(row?.state!=='pending'||req.body.refresh!==true)return view(row);
    await limit('live-status:'+user.id,60);
    try{
      const data=await identity(row.provider_id);
      if(data.reference!==row.reference||data.id!==row.provider_id)throw Error('Unexpected request');
      const state=outcome(data,row.method);
      if(state!=='pending'&&state!=='review'){
        await db.query("UPDATE pilot_identity SET state=$1 WHERE reference=$2 AND state='pending'",[state,row.reference]);
        links.delete(row.reference);
      }
      return view({...row,state});
    }catch{fail(502,'Could not refresh BytID. Try again shortly.')}
  });
  return async owner=>links.delete((await read(owner))?.reference);
}