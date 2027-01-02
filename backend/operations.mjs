import {sandboxTransition} from './functional.mjs';
import {randomUUID} from 'node:crypto';
import {one,fail} from './api.mjs';
import {hostedLink,outcome} from './identity.mjs';

const record=(db,actor,event,subject)=>db.query(
  'INSERT INTO hcs_audit(actor,event,subject) VALUES($1,$2,$3)',[actor,event,subject]);
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
export function operationsRoutes(app,{db,current,seal,open,limit,operations}){
  const checksApi=operations.checks;
  async function requireRole(req,role='customer'){
    const user=await current(req);
    if(user.role!==role)fail(403,'Insufficient permissions.');
    return user;
  }
  async function profile(owner){
    const row=await one(db,'SELECT * FROM hcs_profiles WHERE owner=$1',[owner]);
    const checks=(await db.query('SELECT method,state,link,reference,expires FROM hcs_identity WHERE owner=$1',[owner])).rows;
    return {name:row?open(row.details,owner).name:'',state:row?.state||'draft',reason:row?.reason,
      synthetic:!!operations.synthetic,available:!!(operations.provider||checksApi),
      checks:checks.map(c=>({method:c.method,state:c.state,
        url:c.state==='pending'&&c.link&&new Date(c.expires)>new Date()?(checksApi?open(c.link,'sandbox:'+c.reference).url:open(c.link,c.reference)):undefined}))};
  }
  app.get('/api/profile',async req=>profile((await requireRole(req)).id));
  app.post('/api/profile',async req=>{
    const {id}=await requireRole(req);
    const name=typeof req.body.name==='string'?req.body.name.trim():'';
    if(operations.privateGate&&name!==req.fixture.name)fail(400,'Use your assigned sample name.');
    if(name.length<2||name.length>100||/\p{Cc}/u.test(name))fail();
    const saved=await one(db,`INSERT INTO hcs_profiles(owner,details) VALUES($1,$2)
      ON CONFLICT(owner) DO UPDATE SET details=excluded.details,updated=now()
      WHERE hcs_profiles.state='draft' AND NOT EXISTS(SELECT 1 FROM hcs_identity WHERE owner=$1)
      RETURNING owner`,[id,seal({name},id)]);
    if(!saved)fail(409,'Profile details are locked after identity checks begin.');
    await record(db,id,'profile.saved',id);
    return profile(id);
  });
  app.post('/api/profile/check',async req=>{
    const user=await requireRole(req);
    const {method,action,consent}=req.body;
    if(!['bvn','nin'].includes(method)||!['start','refresh'].includes(action))fail();
    if(!operations.provider&&!checksApi)fail(503,'Identity service is not configured.');
    await limit('profile-check'+user.id,30);
    if(action==='start'){
      if(consent!==true)fail();
      if(Date.now()-new Date(user.created).getTime()>300000)fail(403,'Sign in again before starting verification.');
      const reference=randomUUID();
      await db.transaction(async tx=>{
        const created=await one(tx,`INSERT INTO hcs_identity(owner,method,reference,state)
          SELECT owner,$2,$3,'starting' FROM hcs_profiles WHERE owner=$1 AND state='draft'
          ON CONFLICT DO NOTHING RETURNING owner`,[user.id,method,reference]);
        if(!created)fail(409,'Save a profile first or refresh the existing request.');
        await record(tx,user.id,method+'.consent.v1',user.id);
      });
      if(checksApi){
        await sandboxTransition({db,checks:checksApi,owner:user.id,method,reference,seal,open});
        return profile(user.id);
      }
      try{
        const data=await operations.provider(null,{reference,id_types:[method]});
        const link=operations.synthetic?null:seal(hostedLink(data,reference),reference);
        if(data.reference!==reference||!uuid(data.id)||!Number.isFinite(Date.parse(data.expires_at)))throw Error();
        await db.query(`UPDATE hcs_identity SET provider_id=$1,link=$2,expires=$3,state='pending'
          WHERE reference=$4`,[data.id,link,data.expires_at,reference]);
      }catch{
        await db.query("UPDATE hcs_identity SET state='review' WHERE reference=$1",[reference]);
        fail(502,'Creation unconfirmed. Contact support before retrying.');
      }
    }else{
      if(checksApi){
        if(!await sandboxTransition({db,checks:checksApi,owner:user.id,method,seal,open}))fail(409,'No pending check.');
        return profile(user.id);
      }
      const row=await one(db,"SELECT * FROM hcs_identity WHERE owner=$1 AND method=$2 AND state='pending'",[user.id,method]);
      if(!row)fail(409,'No pending check.');
      const data=await operations.provider(row.provider_id,undefined,row);
      if(data.id!==row.provider_id||data.reference!==row.reference||
        data.environment!==(operations.synthetic?'test':'live'))fail(502,'Unexpected verification response.');
      const state=outcome(data,method);
      if(state!=='pending')await db.transaction(async tx=>{
        const changed=await one(tx,"UPDATE hcs_identity SET state=$1,link=NULL WHERE reference=$2 AND state='pending' RETURNING owner",[state,row.reference]);
        if(changed)await record(tx,user.id,method+'.'+state,user.id);
      });
    }
    return profile(user.id);
  });
  app.post('/api/profile/submit',async req=>{
    const {id}=await requireRole(req);
    await db.transaction(async tx=>{
      const row=await one(tx,`UPDATE hcs_profiles SET state='submitted',updated=now()
        WHERE owner=$1 AND state='draft' AND 2=(SELECT count(*) FROM hcs_identity WHERE owner=$1 AND state='verified')
        RETURNING owner`,[id]);
      if(!row)fail(409,'Both identity checks must be verified before submission.');
      await record(tx,id,'onboarding.submitted',id);
    });
    return profile(id);
  });
  app.get('/api/staff/customers',async req=>{
    const user=await requireRole(req,'reviewer');
    const {credit_access}=await one(db,'SELECT credit_access FROM hcs_users WHERE id=$1',[user.id]);
    const list=await db.query(`SELECT p.owner,p.details,p.state,p.updated,p.reason,
      b.state AS bvn,n.state AS nin,c.owner IS NOT NULL AS shared
      FROM hcs_profiles p LEFT JOIN hcs_identity b ON b.owner=p.owner AND b.method='bvn'
      LEFT JOIN hcs_identity n ON n.owner=p.owner AND n.method='nin'
      LEFT JOIN hcs_credit_reviews c ON c.owner=p.owner AND p.state='approved' AND c.expires>now()
      WHERE p.owner<>$1 ORDER BY (p.state='submitted') DESC,p.updated DESC LIMIT 200`,[user.id]);
    await record(db,user.id,'customers.viewed',null);
    return list.rows.map(({details,shared,...r})=>({...r,name:open(details,r.owner).name,credit:credit_access&&shared}));
  });
  app.post('/api/staff/decision',async req=>{
    const user=await requireRole(req,'reviewer');
    const {owner,state,reason}=req.body;
    if(!uuid(owner)||owner===user.id||!['approved','declined'].includes(state)||
      (state==='declined'&&!['Details differ','Identity review required','Incomplete information'].includes(reason)))fail();
    await db.transaction(async tx=>{
      const row=await one(tx,`UPDATE hcs_profiles SET state=$1,reviewer=$2,reason=$3,updated=now()
        WHERE owner=$4 AND state='submitted' RETURNING owner`,[state,user.id,state==='declined'?reason:null,owner]);
      if(!row)fail(409,'Already reviewed or not submitted.');
      await record(tx,user.id,'onboarding.'+state,owner);
    });
    return {ok:true};
  });
  if(!operations.privateGate)app.post('/api/staff/credit',async req=>{
    const user=await requireRole(req,'reviewer');
    const {owner}=req.body;
    if(!uuid(owner)||owner===user.id)fail();
    const row=await one(db,`SELECT summary FROM hcs_credit_reviews WHERE owner=$1 AND expires>now()
      AND EXISTS(SELECT 1 FROM hcs_profiles WHERE owner=$1 AND state='approved')
      AND EXISTS(SELECT 1 FROM hcs_users WHERE id=$2 AND role='reviewer' AND credit_access)`,[owner,user.id]);
    if(!row)fail(403,'No current authorization.');
    await record(db,user.id,'credit.viewed',owner);
    return open(row.summary,'credit:'+owner);
  });
  if(operations.synthetic&&!operations.privateGate)app.post('/api/services/credit/share-test',async req=>{
    const {id}=await requireRole(req);
    if(req.body.consent!==true)fail();
    const summary=seal({source:'Synthetic bureau',accounts:[{lender:'Example lender',status:'Closed',performance:'Performing'}]},'credit:'+id);
    await db.transaction(async tx=>{
      const saved=await one(tx,`INSERT INTO hcs_credit_reviews(owner,summary,expires)
        SELECT owner,$2,now()+interval '1 day' FROM hcs_profiles WHERE owner=$1 AND state='approved'
        ON CONFLICT DO NOTHING RETURNING owner`,[id,summary]);
      if(!saved)fail(409);
      await record(tx,id,'test.credit.consent',id);
    });
    return {ok:true};
  });
}
