function termii(env,send){
  if(env.HCS_ENABLE_TERMII!=='yes')throw Error('Termii delivery disabled');
  const base=new URL(env.TERMII_BASE_URL);
  if(!/^https:\/\/[a-z0-9.-]+\.termii\.com\/?$/.test(env.TERMII_BASE_URL)||
    !env.TERMII_API_KEY?.trim()||!env.TERMII_SENDER_ID?.trim()||!env.RESEND_API_KEY)
    throw Error('Configure Termii and Resend');
  return async({phone,sms})=>{
    if(!/^\+234[789]\d{9}$/.test(phone)||!/^\d{6}$/.test(sms))throw Error('Invalid SMS request');
    try{
      const response=await send(new URL('/api/sms/send',base),{
        method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(8000),
        body:JSON.stringify({api_key:env.TERMII_API_KEY,to:phone.slice(1),from:env.TERMII_SENDER_ID,
          sms:'Your Heritage verification code is '+sms+'. Never share this code.',type:'plain',channel:'dnd'})
      });
      const result=response.ok&&await response.json();
      const id=result.message_id_str||result.message_id;
      if(result.code!=='ok'||typeof id!=='string'||!id.trim())throw Error();
    }catch{throw Error('SMS acceptance unconfirmed')}
  };
}

export function delivery(env,send=fetch){
  const provider=env.HCS_SMS_PROVIDER??'relay';
  if(!['relay','termii'].includes(provider))throw Error('Unsupported SMS provider');
  const sendSms=provider==='termii'?termii(env,send):null;
  const relay=sendSms?null:new URL(env.OTP_RELAY_URL);
  if(relay&&(relay.protocol!=='https:'||relay.username||relay.password||!env.OTP_RELAY_TOKEN))
    throw Error('Configure an HTTPS delivery relay and token');
  if(!!env.RESEND_API_KEY!==!!env.HCS_FROM_EMAIL)throw Error('Configure both Resend credentials and sender');
  const post=async(url,key,body)=>{
    const response=await send(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Delivery failed');
    return response;
  };
  return async payload=>{
    const {mail,email,...sms}=payload;
    if(!env.RESEND_API_KEY){
      await post(relay,env.OTP_RELAY_TOKEN,payload);
      return;
    }
    if(sendSms)await sendSms(sms);
    else await post(relay,env.OTP_RELAY_TOKEN,sms);
    if(mail){
      const response=await post('https://api.resend.com/emails',env.RESEND_API_KEY,{
        from:env.HCS_FROM_EMAIL,to:[email],subject:'Heritage verification code',
        text:'Your Heritage code is '+mail+'. It expires in five minutes. Do not share it.'});
      if(!(await response.json()).id)throw Error('Email unconfirmed');
    }
  };
}
