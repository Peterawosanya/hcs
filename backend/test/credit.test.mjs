import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {randomUUID} from 'node:crypto';
import {pilotDatabase} from '../pilot.mjs';
import {creditProvider,creditRoutes} from '../credit.mjs';

test('self-review gates consent, checks masked digits, limits fields and prevents replay',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await pilotDatabase(db);
  const id=randomUUID();
  await db.query('INSERT INTO hcs_users(id) VALUES($1)',[id]);
  await db.exec(`CREATE TABLE pilot_identity(owner uuid,method text,reference text,provider_id text,state text);
    CREATE TABLE pilot_email(owner uuid,verified boolean)`);
  await db.query("INSERT INTO pilot_identity VALUES($1,'bvn','ref','id','verified'),($1,'nin','ref2','id2','verified')",[id]);
  await db.query('INSERT INTO pilot_email VALUES($1,true)',[id]);
  let route,calls=0;
  const credit=creditProvider('uvk_live_fake',async(_,options)=>{
    calls++;
    const input=JSON.parse(options.body);
    return Response.json({success:true,data:{reference:input.reference,type:'credit_history',status:'verified',environment:'live',
      data:{bvn:input.id_number,accounts:[],full_name:'private'}}});
  });
  const identity=async()=>({id:'id',reference:'ref',id_number:'000*****001',id_type:'bvn',status:'completed',outcome:'verified',
    liveness:{status:'passed'},verification:{status:'verified',face_match:{status:'matched',liveness:'passed'}}});
  await creditRoutes({post:(_,fn)=>{route=fn}},{db,credit,identity,current:async()=>({id,created:new Date()}),limit:async()=>{}});
  const body={bvn:'00000000001',purpose:'self-accuracy-v1',fee:750,consent:true};
  await assert.rejects(route({body:{...body,consent:false}}));
  await assert.rejects(route({body:{...body,bvn:'00000000002'}}));
  assert.equal(calls,0);
  assert.deepEqual(await route({body}),{state:'received',accounts:[]});
  await assert.rejects(route({body}));
  assert.equal(calls,1);
});