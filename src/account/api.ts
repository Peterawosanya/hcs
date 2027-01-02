import {startAuthentication,startRegistration} from '@simplewebauthn/browser';

type Fixture={name:string;phone:string;email:string};
export type Account = {
  fixture?:Fixture;
  operations?:boolean; board:boolean; sandbox:boolean; phone:string; email:string; role:string; sid:string;
  sessions:{id:string;device:string;seen:string}[];
  keys:{credential:string;created:string}[];
  checks:{method:string;status:string;created:string}[];
};
export type Challenge = {token:string;test?:{mail:string;sms:string}};
export type Health = {fixture?:Fixture;board:boolean;sandbox:boolean};
export class AccountError extends Error {
  constructor(message:string,readonly status:number,readonly code?:string){super(message)}
}
export async function api<T>(route:string,body?:object):Promise<T>{
  const response=await fetch('/api/'+route,{
    method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',
    ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),
    signal:AbortSignal.timeout(30000)
  });
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Account server is not connected.');
  const result=await response.json();
  if(!response.ok){
    if(response.status===401 && (['/app','/admin'].includes(location.pathname)||(location.pathname==='/signup'&&route==='account')) && !route.startsWith('passkeys'))location.replace('/login');
    throw new AccountError(result.error||'Unable to complete request.',response.status,result.code);
  }
  return result;
}
export async function passkey(enroll:boolean | "create"){
  type Options<T>={token:string;options:T};
  const item=await api<Options<Parameters<typeof startRegistration>[0]['optionsJSON']|Parameters<typeof startAuthentication>[0]['optionsJSON']>>(
    'passkeys/options',{kind:enroll==='create'?'create':enroll?'enroll':'authenticate'});
  const response='rp' in item.options ? await startRegistration({optionsJSON:item.options}) :
    await startAuthentication({optionsJSON:item.options});
  return api('passkeys/verify',{token:item.token,response});
}
