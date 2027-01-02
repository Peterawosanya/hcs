import test from 'node:test';
import assert from 'node:assert/strict';
import {createSandbox} from './bytid.mjs';

const id='00000000-0000-4000-8000-000000000001';
const attempt={id,reference:'fixture-01',number:'00000000001',method:'bvn',consent:true};
const passed={id,status:'passed',live:true,usable_for_face_match:true,reference:'fixture-01-face'};
const matched={status:'verified',service:'bvn_face_match',reference:'fixture-01-match',face_match:{status:'matched'}};
function mock(...responses) {
  const calls=[];
  const client=createSandbox({key:'uvk_test_fixture',request:async (url,options)=>{
    calls.push({url,body:options.body && JSON.parse(options.body)});
    assert.equal(options.redirect,'error');
    assert.ok(responses.length);
    return Response.json({success:true,data:{environment:'test', ...responses.shift()}});
  }});
  return {calls,client};
}
test('sandbox only and consent required',async()=>{
  assert.throws(()=>createSandbox({key:'uvk_live_invalid'}));
  const {client,calls}=mock();
  await assert.rejects(client.begin({...attempt,consent:false}));
  await assert.rejects(client.finish({...attempt,number:'123'}));
  assert.equal(calls.length,0);
});
test('hosted check shares only an opaque reference',async()=>{
  const url='https://verify.elasto.ng/liveness/'+id+'#token';
  const session={id,url,status:'pending',reference:passed.reference};
  const {client,calls}=mock(session,{...session,url:'https://example.org'});
  assert.deepEqual(await client.begin(attempt),{id,url});
  assert.deepEqual(calls[0].body,{reference:passed.reference});
  await assert.rejects(client.begin(attempt));
});
for (const method of ['nin','bvn']) test(method+' match requires passed liveness',async()=>{
  const {client,calls}=mock(passed,{...matched,service:method+'_face_match'});
  assert.equal(await client.finish({...attempt,method}),'matched');
  assert.equal(calls[1].url,'https://api.bytid.com/v1/identity/'+method+'/face-match');
  assert.equal(calls[1].body.liveness_session_id,id);
});
for (const status of ['expired','failed','pending']) test('stop on '+status,async()=>{
  const {client,calls}=mock({...passed,status});
  assert.equal(await client.finish(attempt),status);
  assert.equal(calls.length,1);
});
test('same session cannot accept a foreign match reference, wrong service or live response',async()=>{
  const {client}=mock(passed,{...matched,reference:'other-match'},passed,{...matched,service:'nin_face_match'},
    {...passed,environment:'live'});
  for(let i=0;i<3;i++)await assert.rejects(client.finish(attempt));
});

test('reject unrelated sessions, unavailable matches and mismatches',async()=>{
  const {client}=mock({...passed,reference:'other'},passed,{...matched,face_match:null},
    passed,{...matched,face_match:{status:'not_matched'}});
  await assert.rejects(client.finish(attempt));
  assert.equal(await client.finish(attempt),'review');
  assert.equal(await client.finish(attempt),'mismatch');
});