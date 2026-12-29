import {randomUUID} from 'node:crypto';
import {one,fail} from './api.mjs';
import {outcome} from './identity.mjs';

export function creditProvider(key,send=fetch){
  if(!key?.startsWith('uvk_live_'))throw Error('Live pilot only');
  return async(bvn,reference)=>{
    const response=await send('https://api.bytid.com/v1/credit/history',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(19000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({id_number:bvn,reference,consent:true})
    });
    const result=await response.json();
    const d=result.data;
    if(!response.ok||result.success!==true||d?.reference!==reference||
      d.environment!=='live'||d.type!=='credit_history')throw Error('Unconfirmed');
    if(d.status==='not_found')return {state:'not_found'};
    if(d.status!=='verified'||d.data?.bvn!==bvn||!Array.isArray(d.data.accounts))throw Error('Incomplete');
    const label=v=>typeof v==='string'?v.slice(0,100):'Unknown';
    return {state:'received',accounts:d.data.accounts.map(a=>({
      lender:label(a.institution),status:label(a.loan_status),performance:label(a.performance_status),
      opened:label(a.date_opened),currency:label(a.currency),
      opening:Number.isFinite(a.opening_balance)?a.opening_balance:null
    }))};
  };
}

export async function creditRoutes(app,{db,current,identity,credit,limit}){
  await db.exec(`CREATE TABLE IF NOT EXISTS pilot_credit(
    owner uuid PRIMARY KEY REFERENCES hcs_users ON DELETE CASCADE,
    reference uuid UNIQUE NOT NULL, consented timestamptz NOT NULL DEFAULT now(),
    purpose text NOT NULL, state text NOT NULL)`);
  // Limit this private pilot to the existing, dual-verified operator at startup.
  const records=(await db.query(`SELECT b.owner,b.reference,b.provider_id,b.method,b.state,e.verified
    FROM pilot_identity b JOIN pilot_email e ON e.owner=b.owner`)).rows;
  if(new Set(records.map(r=>r.owner)).size===1){
    for(const row of records){
      if(row.state==='pending'&&row.provider_id){
        try{
          const data=await identity(row.provider_id);
          if(data.id===row.provider_id&&data.reference===row.reference&&outcome(data,row.method)==='verified'){
            await db.query("UPDATE pilot_identity SET state='verified' WHERE reference=$1 AND state='pending'",[row.reference]);
            row.state='verified';
          }
        }catch{console.log('Status refresh unavailable')}
      }
      console.log(row.method,row.state,'email verified',!!row.verified);
    }
  }
  const eligible=(await db.query(`SELECT b.owner,b.reference,b.provider_id FROM pilot_identity b
    JOIN pilot_identity n ON n.owner=b.owner JOIN pilot_email e ON e.owner=b.owner
    WHERE b.method='bvn' AND n.method='nin' AND b.state='verified' AND n.state='verified'
    AND e.verified LIMIT 2`)).rows;
  const operator=eligible.length===1?eligible[0]:null;
  console.log('Credit pilot eligibility:',operator?'ready':'requires one verified email, BVN and NIN profile');
  app.post('/api/credit/self',async req=>{
    const user=await current(req);
    if(!operator||user.id!==operator.owner)fail(403,'Requires the original verified email, BVN and NIN profile at startup.');
    if(Date.now()-new Date(user.created).getTime()>300000)fail(403,'Sign out and back in before reviewing your credit.');
    const {bvn,consent,purpose,fee}=req.body;
    if(typeof bvn!=='string'||!/^\d{11}$/.test(bvn)||consent!==true||purpose!=='self-accuracy-v1'||fee!==750)fail();
    await limit('credit:'+user.id,3);
    const check=await identity(operator.provider_id);
    const mask=check.id_number;
    if(check.id!==operator.provider_id||check.reference!==operator.reference||outcome(check,'bvn')!=='verified'||
      typeof mask!=='string'||!/^\d{3}\*{5}\d{3}$/.test(mask)||
      mask!==bvn.slice(0,3)+'*****'+bvn.slice(-3))
      fail(403,'Unable to match the verified BVN. No credit request sent.');
    const reference=randomUUID();
    const row=await one(db,`INSERT INTO pilot_credit(owner,reference,purpose,state)
      VALUES($1,$2,$3,'unconfirmed') ON CONFLICT DO NOTHING RETURNING owner`,[user.id,reference,purpose]);
    if(!row)fail(409,'A credit request already exists. Check BytID before any further inquiry.');
    try{
      const report=await credit(bvn,reference);
      await db.query('UPDATE pilot_credit SET state=$1 WHERE reference=$2',[report.state,reference]);
      return report;
    }catch{fail(502,'Report unconfirmed. Check BytID before making another request.')}
  });
}