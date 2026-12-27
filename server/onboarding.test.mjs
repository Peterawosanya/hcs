import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {onboardingServer} from './onboarding.mjs';
import {createSandbox} from './bytid.mjs';

test('only exact HTTPS hosts and session paths can launch the camera',async()=>{
  const id='00000000-0000-4000-8000-000000000001';
  for(const host of ['bytid.com','verify.elasto.ng','bytid.com.example.org','user@bytid.com','bytid.com:9999']){
    const provider=createSandbox({key:'uvk_test_mock',request:async()=>Response.json({
      success:true,data:{environment:'test',id,reference:'sample-01-face',status:'pending',url:'https://'+host+'/liveness/'+id+'#fixture'}
    })});
    const start=provider.begin({reference:'sample-01',method:'nin',consent:true});
    if(['bytid.com','verify.elasto.ng'].includes(host)) assert.equal((await start).id,id);
    else await assert.rejects(start);
  }
});

async function setup(t,overrides={}){
  let time=0;
  const provider={
    lookup:async()=> 'verified',
    begin:async()=>({id:'private-id',url:'https://bytid.com/liveness/private-id#private-link'}),
    simulate:async()=>{},
    finish:async()=> 'matched',
    ...overrides
  };
  const server=onboardingServer({provider,staff:'fixture',now:()=>time});
  server.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  async function post(route,body={},key='',source=origin){
    const response=await fetch(origin+'/api/verification/'+route,{
      method:'POST',headers:{origin:source,'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(body)
    });
    return {code:response.status,...await response.json()};
  }
  return {post,advance:()=>{time+=31*60000}};
}
const body={method:'nin',scenario:'hosted',consent:true};
test('synthetic inputs and exact origin required',async t=>{
  const {post}=await setup(t);
  assert.equal((await post('start',{...body,number:'00000000001'})).code,400);
  assert.equal((await post('start',{...body,consent:false})).code,400);
  assert.equal((await post('start',body,'','https://example.org')).code,403);
});
test('private polling, staff authorization and minimal queue data',async t=>{
  let finishes=0;
  const {post}=await setup(t,{finish:async()=>{finishes++;return 'matched'}});
  const {token}=await post('start',body);
  assert.equal((await post('queue')).code,403);
  assert.equal((await post('status',{token:'unrelated'})).code,410);
  const {cases}=await post('queue',{},'fixture');
  assert.deepEqual(Object.keys(cases[0]).sort(),['created','method','mode','reference','status']);
  assert.equal((await post('status',{token:cases[0].reference})).code,410);
  for(let i=0;i<2;i++) assert.equal((await post('status',{token})).status,'matched');
  assert.equal(finishes,1);
});
test('expire hosted session and discard staff row',async t=>{
  const {post,advance}=await setup(t);
  const {token}=await post('start',body);
  advance();
  assert.equal((await post('status',{token})).status,'expired');
  advance();
  assert.equal((await post('queue',{},'fixture')).cases.length,0);
});
test('provider errors do not expose details or lead to a match',async t=>{
  const {post}=await setup(t,{lookup:async()=>{throw Error('sensitive')}});
  assert.deepEqual(await post('start',body),{code:502,status:'error'});
});
