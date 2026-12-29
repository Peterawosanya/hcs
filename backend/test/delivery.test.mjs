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