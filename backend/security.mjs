import {createHmac,randomBytes,createCipheriv,createDecipheriv,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export const random=()=>randomBytes(32).toString('base64url');

export function vault(secret){
  if(!/^[a-f0-9]{64}$/i.test(secret??'')) throw Error('Set HCS_MASTER_KEY to a random 32-byte hex secret');
  const key=purpose=>createHmac('sha256',Buffer.from(secret,'hex')).update(purpose).digest();
  const hash=(purpose,text)=>createHmac('sha256',key(purpose)).update(text).digest('hex');
  const seal=(data,context)=>{
    const nonce=randomBytes(12);
    const cipher=createCipheriv('aes-256-gcm',key('storage'),nonce);
    cipher.setAAD(Buffer.from(context));
    const body=Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()]);
    return Buffer.concat([nonce,cipher.getAuthTag(),body]).toString('base64');
  };
  const open=(text,context)=>{
    const buf=Buffer.from(text,'base64');
    const decipher=createDecipheriv('aes-256-gcm',key('storage'),buf.subarray(0,12));
    decipher.setAAD(Buffer.from(context));
    decipher.setAuthTag(buf.subarray(12,28));
    return JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)),decipher.final()]).toString());
  };
  let hashing=0;
  async function pinHash(pin,salt=random()){
    if(hashing>=2)throw Error('PIN verification capacity reached');
    hashing++;
    try{
      const out=await derive(hash('pin',pin),salt,32,{N:131072,r:8,p:1,maxmem:160*1024*1024});
      return salt+'.'+out.toString('hex');
    }finally{hashing--}
  }
  async function verify(pin,stored){
    const value=await pinHash(pin,stored?.split('.')[0]);
    return !!stored && timingSafeEqual(Buffer.from(value),Buffer.from(stored));
  }
  return {hash,seal,open,pinHash,verify};
}
