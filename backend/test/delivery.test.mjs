import test from 'node:test';
import assert from 'node:assert/strict';
import {delivery} from '../delivery.mjs';

test('email and SMS providers only receive their respective verification codes',async()=>{
  const env={OTP_RELAY_URL:'https://example.test/sms',OTP_RELAY_TOKEN:'sms',HCS_FROM_EMAIL:'sender@example.test',RESEND_API_KEY:'test'};
  const calls=[];
  const deliver=delivery(env,async(url,options)=>{
    calls.push([String(url),JSON.parse(options.body)]);
    assert.equal(options.redirect,'error');
    return Response.json({id:'sent'});
  });
  const sms={kind:'signup',phone:'08000000123',sms:'123000'};
  await deliver({...sms,email:'person@example.test',mail:'456000'});
  assert.deepEqual(calls[0],[env.OTP_RELAY_URL,sms]);
  assert.match(calls[1][1].text,/456000/);
  assert.ok(!JSON.stringify(calls[1]).includes(sms.sms));
  assert.throws(()=>delivery({...env,OTP_RELAY_URL:'http://example.test'}));
  await assert.rejects(delivery(env,async()=>Response.error())(sms));
});

const config={HCS_SMS_PROVIDER:'termii',HCS_ENABLE_TERMII:'yes',TERMII_BASE_URL:'https://fixture.termii.com',
  TERMII_API_KEY:'fake-key',TERMII_SENDER_ID:'Heritage',RESEND_API_KEY:'fixture',HCS_FROM_EMAIL:'sender@example.test'};
const data={phone:'+2348000000123',sms:'012345',email:'person@example.test',mail:'456000',kind:'signup'};

test('Termii requires opt-in, approved host suffix and separate email delivery',()=>{
  for(const override of [{HCS_ENABLE_TERMII:undefined},{HCS_ENABLE_TERMII:'no'},{TERMII_API_KEY:''},
    {TERMII_BASE_URL:'https://fixture.termii.com.example.test'},{RESEND_API_KEY:''},{HCS_SMS_PROVIDER:'other'}])
    assert.throws(()=>delivery({...config,...override}));
});

test('simulated transactional SMS stays separate from email',async()=>{
  const calls=[];
  await delivery(config,async(url,options)=>{
    calls.push([String(url),JSON.parse(options.body),options]);
    return Response.json(calls.length===1?{code:'ok',message_id:'fixture'}:{id:'fixture'});
  })(data);
  assert.equal(calls.length,2);
  const [url,body,options]=calls[0];
  assert.equal(url,config.TERMII_BASE_URL+'/api/sms/send');
  assert.equal(options.redirect,'error');
  assert.equal(body.channel,'dnd');
  assert.equal(body.to,data.phone.slice(1));
  assert.match(body.sms,/012345/);
  assert.doesNotMatch(JSON.stringify(body),/456000|example.test/);
  assert.doesNotMatch(JSON.stringify(calls[1]),/012345|fake-key/);
});

test('ambiguous SMS outcomes stop without retry, fallback or leaking errors',async()=>{
  for(const result of [Response.error(),Response.json({code:'ok'}),Response.json({code:'failed',message_id:'x'}),new Response('private')]){
    let count=0;
    await assert.rejects(delivery(config,async()=>{count++;return result})(data),/^Error: SMS acceptance unconfirmed$/);
    assert.equal(count,1);
  }
});
