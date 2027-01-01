import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {makeApp} from './api.mjs';

async function exercise(db,origin){
  let codes;
  const provider=async(id,body,row)=>{
    if(id)return {id,reference:row.reference,environment:'live',status:'completed',outcome:'verified',
      id_type:row.method,verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}},liveness:{status:'passed'}};
    const requestId=randomUUID();
    return {id:requestId,reference:body.reference,status:'pending',url:'https://bytid.com/kyc/'+requestId+'#fake',
      environment:'live',expires_at:new Date(Date.now()+300000).toISOString()};
  };
  const app=await makeApp({origin,db,secret:randomBytes(32).toString('hex'),operations:{provider},deliver:async d=>{codes=d}});
  try{
    let cookie='';
    const call=(path,payload)=>app.inject({url:'/api/'+path,method:payload?'POST':'GET',headers:{cookie,origin},payload});
    const auth=async (kind,n=1)=>{
      const pin='synthetic-passphrase';
      const start=await call('auth/start',{kind,pin,email:'example'+n+'@example.test',phone:'0800000000'+n});
      assert.equal(start.statusCode,200);
      const response=await call('auth/finish',{...codes,pin,token:start.json().token});
      assert.equal(response.statusCode,200);
      if(kind!=='recover')cookie=response.headers['set-cookie'].split(';')[0];
    };
    await auth('signup');
    assert.equal((await call('profile',{name:'Test Profile'})).statusCode,200);
    assert.equal((await call('staff/customers')).statusCode,403);
    await auth('recover');
    assert.equal((await call('account')).statusCode,401);
    await auth('login');
    assert.equal((await call('profile')).json().name,'Test Profile');
    for(const method of ['bvn','nin']){
      for(const action of ['start','refresh']){
        const response=await call('profile/check',{method,action,consent:true});
        assert.equal(response.statusCode,200);
      }
    }
    assert.equal((await call('profile/submit',{})).statusCode,200);
    assert.equal((await call('profile')).json().state,'submitted');
    assert.equal((await db.query('SELECT 1 FROM hcs_credit_reviews LIMIT 1')).rows.length,0);
  }finally{await app.close()}
}

export async function smoke(pool,origin){
  const rollback=new Error('Synthetic run finished');
  const empty='SELECT 1 FROM hcs_users UNION ALL SELECT 1 FROM hcs_credit_reviews LIMIT 1';
  try{
    await pool.transaction(async tx=>{
      assert.equal((await tx.query(empty)).rows.length,0);
      // Keep every operation on one connection. Any error aborts the entire test.
      const db={query:(...args)=>tx.query(...args),transaction:fn=>fn(db)};
      await exercise(db,origin);
      throw rollback;
    });
    throw Error('Expected rollback');
  }catch(error){if(error!==rollback)throw error}
  assert.equal((await pool.query(empty)).rows.length,0);
}
