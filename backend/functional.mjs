import {createSandbox} from '../server/bytid.mjs';

// Own the provider identifiers on the server. Never accept them from a browser.
export function sandboxChecks(env,request){
  const client=createSandbox({key:env.BYTID_SANDBOX_KEY,request});
  const numbers={bvn:env.HCS_SANDBOX_BVN,nin:env.HCS_SANDBOX_NIN};
  if(Object.values(numbers).some(n=>typeof n!=='string'||!/^\d{11}$/.test(n)))
    throw Error('BytID sandbox fixtures required');
  return {
    async start(method,reference){
      const attempt={method,reference,number:numbers[method],consent:true};
      const status=await client.lookup(attempt);
      if(status!=='verified')return {state:status};
      const {id,url}=await client.begin(attempt);
      return {state:'pending',id,url,number:attempt.number};
    },
    async refresh(row,number){
      if(numbers[row.method]!==number)return 'review';
      const status=await client.finish({method:row.method,reference:row.reference,
        id:row.provider_id,number,consent:true});
      if(status==='matched')return 'verified';
      if(status==='mismatch')return 'face_mismatch';
      return ['pending','expired','failed','not_found'].includes(status)?status:'review';
    }
  };
}

// Claim a pending attempt before the external call. A crash leaves it locked for review.
export async function sandboxTransition({db,checks,owner,method,reference,seal,open}){
  const initial=!!reference;
  const row=initial?{reference}: (await db.query(
    "UPDATE hcs_identity SET state='checking' WHERE owner=$1 AND method=$2 AND state='pending' RETURNING *",
    [owner,method])).rows[0];
  if(!row)return false;
  const context='sandbox:'+row.reference;
  let state='review',link=null,id=null;
  try{
    if(initial){
      const next=await checks.start(method,row.reference);
      if(next.state==='pending'){
        link=seal({url:next.url,number:next.number},context);
        id=next.id;
      }
      state=next.state;
    }else{
      id=row.provider_id;
      state=new Date(row.expires)<=new Date()?'expired':await checks.refresh(row,open(row.link,context).number);
      if(state==='pending')link=row.link;
    }
  }catch{
    // Unknown provider outcomes must never authorize submission or retry a match.
    state='review';
  }
  await db.transaction(async tx=>{
    const changed=await tx.query(`UPDATE hcs_identity SET state=$1,provider_id=$2,link=$3,
      expires=CASE WHEN $4 THEN now()+interval '15 minutes' ELSE expires END
      WHERE reference=$5 AND owner=$6 AND method=$7 AND state=$8 RETURNING owner`,
      [state,id,link,initial,row.reference,owner,method,initial?'starting':'checking']);
    if(!changed.rows.length)throw Error('Attempt changed');
    await tx.query('INSERT INTO hcs_audit(actor,event,subject) VALUES($1,$2,$3)',
      [owner,'sandbox.'+method+'.'+state,row.reference]);
  });
  return true;
}
