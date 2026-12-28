import {randomUUID} from 'node:crypto';
import {fail,one} from './api.mjs';

const reasons=new Map([
  ['invalid_api_key','BytID rejected the API key.'],
  ['insufficient_balance','BytID reports insufficient funds.'],
  ['live_not_enabled','BytID has not enabled live access for this business.'],
  ['ip_not_allowed','The current IP address is not allowed by the BytID key.'],
  ['insufficient_scope','The BytID key lacks permission to create verification links.'],
  ['business_suspended','BytID reports this business is suspended.'],
  ['duplicate_reference','BytID already has this reference. Check Verification Links or contact BytID.'],
  ['rate_limited','BytID rate limit reached. Wait before retrying.'],
  ['validation_error','BytID rejected the request fields.']
]);
class ProviderError extends Error {}

export function bytid(key,send=fetch){
  if(!/^uvk_live_[A-Za-z0-9_-]+$/.test(key||''))throw Error('Missing or invalid BytID live key');
  return async (id,body)=>{
    const response=await send('https://api.bytid.com/v1/kyc/requests'+(id?'/'+encodeURIComponent(id):''),{
      method:id?'GET':'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok||result?.success!==true){
      const reason=reasons.get(result?.error?.code);
      const error=new ProviderError(reason||'BytID returned HTTP '+response.status+' without a confirmed result.');
      error.rejected=[400,401,402,403,422,429].includes(response.status)&&!!reason&&result.error.code!=='duplicate_reference';
      throw error;
    }
    if(result.data?.environment!=='live')throw new ProviderError('BytID did not confirm the live environment.');
    return result.data;
  };
}

export function hostedLink(data,reference){
  const url=URL.parse(data.url);
  if(data.reference!==reference||data.status!=='pending'||typeof data.id!=='string'||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.id))
    throw new ProviderError('BytID returned inconsistent request details. Check Verification Links.');
  if(!url||!['https://bytid.com','https://verify.elasto.ng','https://verify.bytid.com'].includes(url.origin)||
    url.username||url.password||url.search||url.pathname!=='/kyc/'+data.id||!url.hash)
    throw new ProviderError('BytID link failed domain, path or token validation. Check Verification Links.');
  return url.href;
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
  await db.exec(`ALTER TABLE pilot_identity ADD COLUMN IF NOT EXISTS previous_reference uuid,
    ADD COLUMN IF NOT EXISTS previous_consent timestamptz,
    ADD COLUMN IF NOT EXISTS first_reference uuid, ADD COLUMN IF NOT EXISTS first_consent timestamptz`);
  await db.exec("UPDATE pilot_identity SET state='review' WHERE state='starting' AND provider_id IS NULL");
  await db.exec(`DO $migration$ BEGIN
    IF EXISTS (SELECT FROM pg_constraint WHERE conrelid='pilot_identity'::regclass
      AND contype='p' AND cardinality(conkey)=1) THEN
      ALTER TABLE pilot_identity DROP CONSTRAINT pilot_identity_pkey,
        ADD PRIMARY KEY (owner,method);
    END IF;
  END $migration$`);
  const links=new Map();
  const read=(owner,method)=>{
    if(!['bvn','nin'].includes(method))fail();
    return one(db,'SELECT * FROM pilot_identity WHERE owner=$1 AND method=$2',[owner,method]);
  };
  function view(row){
    if(!row)return {state:'ready'};
    const {state,method,reference}=row;
    return {state,method,first:row.first_reference||undefined,previous:row.previous_reference||undefined,...(state==='rejected'?{retry:true}:state==='review'&&!row.provider_id?{reference}:{}),url:state==='pending'?links.get(reference):undefined};
  }
  app.post('/api/identity/start',async req=>{
    const user=await current(req);
    const {method,consent}=req.body;
    if(consent!==true||!['bvn','nin'].includes(method))fail();
    if(Date.now()-new Date(user.created).getTime()>300000)fail(403,'Sign out and back in to start a check.');
    await limit(req.body.retry===true?'live-retry':'live-start',3);
    const replacing=req.body.replace!==undefined;
    if(replacing&&(req.body.retry||req.body.acceptNewCharges!==true||
      typeof req.body.replace!=='string'||!/^[a-f0-9-]{36}$/.test(req.body.replace)))fail();
    const row=replacing?
      await one(db,`UPDATE pilot_identity SET first_reference=previous_reference,first_consent=previous_consent,
        previous_reference=reference,previous_consent=consented,
        reference=$1,consented=now(),state='starting'
        WHERE owner=$2 AND method=$3 AND reference::text=$4 AND first_reference IS NULL
        AND state='review' AND provider_id IS NULL RETURNING *`,[randomUUID(),user.id,method,req.body.replace]):
      req.body.retry===true?
      await one(db,`UPDATE pilot_identity SET state='starting',consented=now()
        WHERE owner=$1 AND method=$2 AND state='rejected' AND provider_id IS NULL RETURNING *`,[user.id,method]):
      await one(db,`INSERT INTO pilot_identity(owner,method,reference,state)
      VALUES($1,$2,$3,'starting') ON CONFLICT DO NOTHING RETURNING *`,[user.id,method,randomUUID()]);
    if(!row)fail(409,'A check already exists. Refresh its status.');
    const {reference}=row;
    try{
      const data=await identity(null,{reference,id_types:[method]});
      const href=hostedLink(data,reference);
      const saved=await one(db,"UPDATE pilot_identity SET provider_id=$1,state='pending' WHERE reference=$2 RETURNING *",[data.id,reference]);
      if(!saved)throw Error('Profile removed');
      links.set(reference,href);
      return view(saved);
    }catch(error){
      await db.query("UPDATE pilot_identity SET state=$2 WHERE reference=$1",[reference,error.rejected?'rejected':'review']);
      const message=error instanceof ProviderError?error.message:
        error.name==='TimeoutError'?'BytID timed out. Check Verification Links before retrying.':
        error instanceof TypeError?'Connection to BytID failed. Check your internet and Verification Links.':
        'Local storage failed. Check Verification Links before retrying.';
      fail(502,message);
    }
  });
  app.post('/api/identity/recover',async req=>{
    const user=await current(req);
    const row=await read(user.id,req.body.method);
    const id=req.body.id;
    if(row?.state!=='review'||row.provider_id||typeof id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))
      fail(400,'Enter the hosted KYC request ID from BytID.');
    await limit('recover:'+user.id,8);
    let data;
    try{data=await identity(id)}catch{fail(502,'Unable to confirm this request with BytID. Check the ID.')}
    if(data.id!==id||data.reference!==row.reference||data.environment!=='live'||
      data.id_types?.length!==1||data.id_types[0]!==row.method||(data.id_type&&data.id_type!==row.method))
      fail(409,'This request does not match your original check.');
    const state=outcome(data,row.method);
    if(state==='review')fail(409,'BytID has not returned a conclusive status.');
    const saved=await one(db,`UPDATE pilot_identity SET provider_id=$1,state=$2
      WHERE owner=$3 AND reference=$4 AND state='review' AND provider_id IS NULL RETURNING *`,
      [id,state,user.id,row.reference]);
    if(!saved)fail(409,'Refresh your status.');
    return view(saved);
  });
  app.post('/api/identity/status',async req=>{
    const user=await current(req);
    const row=await read(user.id,req.body.method);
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
  return async owner=>{
    for(const method of ['bvn','nin'])links.delete((await read(owner,method))?.reference);
  };
}