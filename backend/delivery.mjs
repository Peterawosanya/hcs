export function delivery(env,send=fetch){
  const relay=new URL(env.OTP_RELAY_URL);
  if(relay.protocol!=='https:'||relay.username||relay.password||!env.OTP_RELAY_TOKEN)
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
    await post(relay,env.OTP_RELAY_TOKEN,sms);
    if(mail){
      const response=await post('https://api.resend.com/emails',env.RESEND_API_KEY,{
        from:env.HCS_FROM_EMAIL,to:[email],subject:'Heritage verification code',
        text:'Your Heritage code is '+mail+'. It expires in five minutes. Do not share it.'});
      if(!(await response.json()).id)throw Error('Email unconfirmed');
    }
  };
}