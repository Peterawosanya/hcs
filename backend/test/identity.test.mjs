import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {randomUUID,randomBytes} from 'node:crypto';
import {bytid,outcome,hostedLink} from '../identity.mjs';
import {makeApp} from '../api.mjs';
import {pilotDatabase} from '../pilot.mjs';
import {vault} from '../security.mjs';

test('BytID hosted URL accepts the observed domain and rejects unrelated links',()=>{
  const id=randomUUID(),reference=randomUUID();
  const url='https://bytid.com/kyc/'+id+'#fake';
  const data={id,reference,url,status:'pending'};
  assert.equal(hostedLink(data,reference),url);
  for(const bad of [url.replace('bytid.com','bytid.com.example.org'),url.replace(id,randomUUID()),url.split('#')[0],url.replace('https','http'),url.replace('bytid.com','x@bytid.com')])
    assert.throws(()=>hostedLink({...data,url:bad},reference));
  assert.throws(()=>hostedLink(data,randomUUID()));
});

const passed={status:'completed',outcome:'verified',id_type:'nin',liveness:{status:'passed'},
  verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}}};

test('rejects sandbox, incomplete and inconsistent evidence',async()=>{
  assert.throws(()=>bytid('uvk_test_fake'));
  await assert.rejects(bytid('uvk_live_fake',async()=>Response.json({success:true,data:{environment:'sandbox'}}))('id'));
  assert.equal(outcome(passed,'bvn'),'review');
  assert.equal(outcome({...passed,liveness:null},'nin'),'review');
  assert.equal(outcome({...passed,outcome:'face_mismatch'},'nin'),'face_mismatch');
  assert.equal(outcome({status:'pending',expires_at:'2000-01-01'},'nin'),'expired');
});

test('hosted NIN check with consent, duplicate protection, isolation and server confirmation',async t=>{
  const db=new PGlite();
  await pilotDatabase(db);
  const secret=randomBytes(32).toString('hex');
  const id=randomUUID();
  const url='https://verify.elasto.ng/kyc/'+id+'#fake';
  let data,calls=0,refused;
  const identity=bytid('uvk_live_fake',async (path,options)=>{
    calls++;
    assert.equal(options.redirect,'error');
    if(options.method==='POST'){
      const input=JSON.parse(options.body);
      assert.deepEqual(input.id_types,[calls>6?'bvn':'nin']);
      if(calls===4){
        refused=input.reference;
        return Response.json({error:{code:'insufficient_scope',message:'sensitive'}},{status:403});
      }
      if(refused){
        assert.equal(input.reference,refused);
        return Response.json({error:{code:'duplicate_reference'}},{status:409});
      }
      data={reference:input.reference,id,environment:'live',status:'pending',url};
    }else assert.ok(path.endsWith('/'+id));
    return Response.json({success:true,data});
  });
  const origin='http://localhost:4192';
  const app=await makeApp({db,secret,origin,identity,pilot:true,board:true});
  t.after(async()=>{await app.close();await db.close()});
  for(const token of ['a','b']){
    const user=randomUUID();
    await db.query('INSERT INTO hcs_users(id) VALUES($1)',[user]);
    await db.query("INSERT INTO hcs_sessions(token,id,owner,device,expires) VALUES($1,$2,$3,'Browser',now()+interval '1 hour')",
      [vault(secret).hash('session',token),randomUUID(),user]);
  }
  const post=(route,payload,token='a')=>app.inject({method:'POST',url:'/api/identity/'+route,payload:{method:'nin',...payload},
    headers:{origin,host:'localhost:4192',cookie:'hcs-live-pilot='+token}});
  const body={method:'nin',consent:true};
  assert.equal((await post('start',body,'bad')).statusCode,401);
  assert.equal((await post('start',{method:'nin'})).statusCode,400);
  assert.equal(calls,0);
  assert.equal((await post('start',body)).json().url,url);
  assert.equal((await post('start',body)).statusCode,409);
  assert.equal((await post('status',{refresh:true},'b')).json().state,'ready');
  assert.equal(calls,1);
  const reference=data.reference;
  data={...data,...passed,reference:randomUUID(),id_number:'private'};
  assert.equal((await post('status',{refresh:true})).statusCode,502);
  data.reference=reference;
  assert.deepEqual((await post('status',{refresh:true})).json(),{method:'nin',state:'verified'});
  assert.equal(calls,3);
  const denied=await post('start',body,'b');
  assert.match(denied.json().error,/lacks permission/);
  assert.equal((await post('status',{},'b')).json().retry,true);
  assert.equal((await post('start',{...body,retry:true},'b')).statusCode,502);
  assert.equal((await post('start',{...body,retry:true},'b')).statusCode,409);
  assert.equal((await post('status',{},'b')).json().reference,refused);
  assert.equal(calls,5);
  const original=refused;
  const replacement={...body,replace:original,acceptNewCharges:true};
  await db.query('DELETE FROM hcs_limits');
  assert.equal((await post('start',{...replacement,acceptNewCharges:false},'b')).statusCode,400);
  assert.equal(calls,5);
  refused=undefined;
  const fresh=(await post('start',replacement,'b')).json();
  assert.equal(fresh.previous,original);
  assert.equal(fresh.url,url);
  assert.notEqual(data.reference,original);
  assert.equal((await post('start',replacement,'b')).statusCode,409);
  assert.equal(calls,6);
  // Simulate the original unresolved record for the independent recovery checks.
  await db.query("UPDATE pilot_identity SET reference=$1,previous_reference=NULL,provider_id=NULL,state='review' WHERE previous_reference=$1",[original]);
  refused=original;
  data={...data,...passed};
  data.id_types=['nin'];
  assert.equal((await post('recover',{id},'b')).statusCode,409);
  data.reference=refused;
  data.status='pending';
  assert.deepEqual((await post('recover',{id},'b')).json(),{method:'nin',state:'pending'});
  data.status='completed';
  assert.equal((await post('status',{refresh:true},'b')).json().state,'verified');
  assert.equal((await post('status',{method:'bvn'},'b')).json().state,'ready');
  await db.query('DELETE FROM hcs_limits');
  refused=undefined;
  assert.equal((await post('start',{method:'bvn',consent:true},'b')).json().state,'pending');
  assert.equal((await post('status',{},'b')).json().state,'verified');
});