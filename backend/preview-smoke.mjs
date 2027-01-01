import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {makeApp} from './api.mjs';

async function exercise(db,origin){
  let codes;
  let stage='app_init';
  const provider=async(id,body,row)=>{
    if(id)return {id,reference:row.reference,environment:'live',status:'completed',outcome:'verified',
      id_type:row.method,verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}},liveness:{status:'passed'}};
    const requestId=randomUUID();
    return {id:requestId,reference:body.reference,status:'pending',url:'https://bytid.com/kyc/'+requestId+'#fake',
      environment:'live',expires_at:new Date(Date.now()+300000).toISOString()};
  };
  let app;
  try{
  app=await makeApp({origin,db,secret:randomBytes(32).toString('hex'),operations:{provider},deliver:async d=>{codes=d}});
    let cookie='';
    const call=(path,payload)=>app.inject({url:'/api/'+path,method:payload?'POST':'GET',headers:{cookie,origin},payload});
    const auth=async (kind,n=1)=>{
      const pin='synthetic-passphrase';
      stage=kind+'_start';
      const start=await call('auth/start',{kind,pin,email:'example'+n+'@example.test',phone:'0800000000'+n});
      assert.equal(start.statusCode,200);
      stage=kind+'_finish';
      const response=await call('auth/finish',{...codes,pin,token:start.json().token});
      assert.equal(response.statusCode,200);
      if(kind!=='recover')cookie=response.headers['set-cookie'].split(';')[0];
    };
    await auth('signup');
    stage='profile_write';
    assert.equal((await call('profile',{name:'Test Profile'})).statusCode,200);
    stage='staff_denial';
    assert.equal((await call('staff/customers')).statusCode,403);
    await auth('recover');
    stage='recovery_session_invalidation';
    assert.equal((await call('account')).statusCode,401);
    await auth('login');
    stage='profile_read';
    assert.equal((await call('profile')).json().name,'Test Profile');
    for(const method of ['bvn','nin']){
      for(const action of ['start','refresh']){
        stage=method+'_'+action;
        const response=await call('profile/check',{method,action,consent:true});
        assert.equal(response.statusCode,200);
      }
    }
    stage='profile_submit';
    assert.equal((await call('profile/submit',{})).statusCode,200);
    stage='submitted_state';
    assert.equal((await call('profile')).json().state,'submitted');
    stage='credit_empty';
    assert.equal((await db.query('SELECT 1 FROM hcs_credit_reviews LIMIT 1')).rows.length,0);
  }catch(error){console.warn('HCS 10D synthetic stage failed:',stage,'code='+safeCode(error),'status='+(Number.isInteger(error?.actual)&&error.actual>=100&&error.actual<=599?error.actual:'unknown'),safeDetails(error));throw error}
  finally{if(app)await app.close()}
}

const safeCode=error=>/^(?:[0-9A-Z]{5}|FST_ERR_[A-Z_]+|AVV_ERR_[A-Z_]+)$/.test(error?.code||'')||['ERR_ASSERTION','ERR_MODULE_NOT_FOUND','ERR_INVALID_ARG_TYPE','ERR_REQUIRE_ESM'].includes(error?.code)?error.code:'OTHER';
const safeDetails=error=>{
 const m=String(error?.message||'');
 const kind=['TypeError','ReferenceError','Error','AssertionError','FastifyError','SyntaxError'].includes(error?.name)?error.name:'OTHER';
 const category=/cannot read properties of (undefined|null)/i.test(m)?'NULL_PROPERTY':/is not a function/i.test(m)?'NOT_FUNCTION':/require is not defined/i.test(m)?'REQUIRE_UNDEFINED':/cannot find (module|package)|module not found/i.test(m)?'MISSING_MODULE':/timed? ?out/i.test(m)?'TIMEOUT':/already.*(listen|start|boot)/i.test(m)?'ALREADY_STARTED':/payload/i.test(m)?'PAYLOAD':/permission denied/i.test(m)?'PERMISSION':'OTHER';
 const frame=(String(error?.stack||'').split('\n').slice(1,6).map(x=>x.match(/(?:node_modules\/(?:@[-\w]+\/)?[-\w]+(?:\/[-\w.]+){0,5}|(?:api|preview-smoke|db|runtime)\.mjs|node:internal[-\w.:/]+):\d+:\d+/)?.[0]||'OTHER')).join('|');
 const knownModules=['set-cookie-parser','light-my-request','cookie','fastify','@fastify/cookie','@simplewebauthn/server','@fastify/rate-limit','pino','avvio','pg'];
 const modules=knownModules.filter(name=>m.includes('/node_modules/'+name+'/')||m.includes('node_modules\\\\'+name+'\\\\'));
 return 'kind='+kind+' category='+category+' node='+process.versions.node+' requireModule='+Boolean(process.features?.require_module)+' modules='+modules.join(',')+' frames='+frame;
};
export async function smoke(pool,origin){
  let stage='transaction_begin';
  const rollback=new Error('Synthetic run finished');
  const empty='SELECT 1 FROM hcs_users UNION ALL SELECT 1 FROM hcs_credit_reviews LIMIT 1';
  try{
    await pool.transaction(async tx=>{
      stage='pre_test_empty';
      assert.equal((await tx.query(empty)).rows.length,0);
      // Keep every operation on one connection. Any error aborts the entire test.
      const db={query:(...args)=>tx.query(...args),transaction:fn=>fn(db)};
      stage='onboarding_exercise';
      await exercise(db,origin);
      stage='rollback';
      throw rollback;
    });
    throw Error('Expected rollback');
  }catch(error){if(error!==rollback){console.warn('HCS 10D synthetic transaction stage failed:',stage,'code='+safeCode(error));throw error}}
  stage='post_test_empty';
  try {assert.equal((await pool.query(empty)).rows.length,0)}catch(error){console.warn('HCS 10D synthetic transaction stage failed:',stage,'code='+safeCode(error));throw error}
}
