import {operationsRoutes} from './operations.mjs';
import {creditRoutes} from './credit.mjs';
import {pilotEmail} from './email-pilot.mjs';
import {identityRoutes} from './identity.mjs';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import {randomUUID,randomInt,timingSafeEqual} from 'node:crypto';
import {vault,random} from './security.mjs';
import {passkeys} from './passkeys.mjs';

export const fail=(status=400,message='Check your details and try again.')=>{
  throw Object.assign(new Error(message),{status,public:true});
};
export const one=async(db,sql,args=[])=> (await db.query(sql,args)).rows[0];
export const audit=(db,user,event)=>db.query('INSERT INTO hcs_audit(actor,event) VALUES($1,$2)',[user,event]);
const otp=()=>String(randomInt(100000,1000000));
const validPin=pin=>typeof pin==='string' && /^\d{6}$/.test(pin) && !/^(\d)\1{5}$|^123456$|^654321$/.test(pin);
const wrong=()=>fail(401,'Verification failed. Check your details or request new codes.');

export async function makeApp({db,secret,origin,deliver,board=false,sandbox,pilot=false,identity,mail,credit,operations}){
  const privateTest=!!operations?.privateGate;
  const functional=!!operations?.checks;
  if(functional&&(!privateTest||operations.provider||operations.synthetic))throw Error('Invalid sandbox mode');
  if(privateTest&&(board||deliver||identity||credit||mail||(!operations.synthetic&&!functional)))throw Error('Invalid private pilot');
  if(operations&&(pilot||sandbox||(board||(privateTest&&!functional))!==!!operations.synthetic||board&&origin!=='http://localhost:4193'))
    throw Error('Invalid operations environment');
  if(identity && !pilot)throw Error('Live identity requires local pilot');
  if(pilot && (!board || sandbox || deliver || origin!==(identity?'http://localhost:4192':'http://localhost:4191')))throw Error('Local passkey pilot only');
  const site=new URL(origin);
  if(site.origin!==origin || (board ? !['localhost','127.0.0.1'].includes(site.hostname) : site.protocol!=='https:'))
    throw Error('Invalid application origin');
  if(!board && !privateTest && (!deliver || sandbox))throw Error('Production requires a delivery service and excludes sandbox checks');
  const app=Fastify({bodyLimit:32768,logger:false,requestTimeout:15000});
  if(privateTest){
    app.decorateRequest('fixture',null);
    app.addHook('onRequest',operations.privateGate);
  }
  const {hash,open,seal,pinHash,verify}=vault(secret);
  const name=operations&&board?'hcs-integration':identity?'hcs-live-pilot':pilot?'hcs-pilot':board?'hcs-test':'__Host-hcs';
  const options={path:'/',httpOnly:true,sameSite:'strict',secure:!board};
  await app.register(cookie);
  await app.register(rateLimit,{max:board?300:90,timeWindow:60000});
  app.setErrorHandler((err,req,reply)=>{
    if(err.public)return reply.code(err.status).send({error:err.message});
    if(err.statusCode===429)return reply.code(429).send({error:'Too many requests. Try later.'});
    const code=err.statusCode>=400&&err.statusCode<500?err.statusCode:503;
    return reply.code(code).send({error:code===503?'Service unavailable. Try again.':'Request rejected.'});
  });
  app.addHook('onRequest',async(req,reply)=>{
    reply.header('Cache-Control','no-store').header('X-Content-Type-Options','nosniff')
      .header('Referrer-Policy','no-referrer')
      .header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if(!board)reply.header('Strict-Transport-Security','max-age=31536000');
    if(board && req.headers.host!==site.host)fail(403);
    if(!['GET','HEAD'].includes(req.method) && (req.headers.origin!==origin ||
      req.headers['content-type']?.split(';')[0]!=='application/json'))fail(403,'Request rejected.');
  });
  app.addHook('preValidation',async req=>{
    if(req.method==='POST' && (!req.body || typeof req.body!=='object' || Array.isArray(req.body)))fail();
  });
  const sessionKey=req=>hash('session',req.cookies[name]||'');
  async function current(req){
    const row=await one(db,`UPDATE hcs_sessions s SET seen=now() FROM hcs_users u
      WHERE s.owner=u.id AND s.token=$1 AND s.expires>now() AND s.seen>now()-interval '20 minutes'
      RETURNING s.id AS sid,s.created,u.id,u.role,u.contact,u.version`,[sessionKey(req)]);
    if(!row)fail(401,'Sign in again.');
    if(privateTest&&open(row.contact,row.id).email!==req.fixture.email)fail(401,'Sign in again.');
    return row;
  }
  async function issue(tx,req,user){
    const token=random();
    const ua=req.headers['user-agent']||'';
    const device=/Android/i.test(ua)?'Android':/iPhone|iPad/i.test(ua)?'iOS':/Windows/i.test(ua)?'Windows':'Browser';
    await tx.query('DELETE FROM hcs_sessions WHERE token=$1',[sessionKey(req)]);
    await tx.query(`INSERT INTO hcs_sessions(token,id,owner,device,expires)
      VALUES($1,$2,$3,$4,now()+interval '8 hours')`,[hash('session',token),randomUUID(),user,device]);
    await audit(tx,user,'session.opened');
    return token;
  }
  function setSession(reply,token){
    reply.setCookie(name,token,{...options,maxAge:28800});
    return {ok:true};
  }
  async function limit(text,max){
    const {hits}=await one(db,`INSERT INTO hcs_limits AS l VALUES($1,1,now()+interval '15 minutes')
      ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN l.expires<=now() THEN 1 ELSE l.hits+1 END,
      expires=CASE WHEN l.expires<=now() THEN excluded.expires ELSE l.expires END RETURNING hits`,[hash('bucket',text)]);
    if(hits>max)fail(429,'Too many attempts. Try again in 15 minutes.');
  }
  const store=async(kind,data)=>{
    const token=random();
    await db.query(`INSERT INTO hcs_challenges VALUES($1,$2,$3,0,now()+interval '5 minutes')`,
      [hash('challenge',token),kind,seal(data,token)]);
    return token;
  };
  app.get('/api/health',async req=>{await db.query('SELECT 1 FROM hcs_users LIMIT 1');return {ok:true,board:board||privateTest,fixture:req.fixture,sandbox:functional||!!sandbox}});
  if(pilot){
    const emailStatus=await pilotEmail(app,{db,hash,pinHash,verify,limit,current,issue,setSession,mail});
    const forget=identity?await identityRoutes(app,{db,current,identity,limit}):null;
    if(identity&&credit)await creditRoutes(app,{db,current,identity,credit,limit});
    passkeys(app,{origin,rpID:site.hostname,db,current,store,hash,open,issue,setSession,limit,pilot});
    app.get('/api/account',async req=>{
      const user=await current(req);
      return {...await emailStatus(user.id),identity:!!identity,profile:user.id.slice(0,8),authenticated:user.created};
    });
    app.post('/api/auth/logout',async(req,reply)=>{
      await db.query('DELETE FROM hcs_sessions WHERE token=$1',[sessionKey(req)]);
      reply.clearCookie(name,options);
      return {ok:true};
    });
    app.post('/api/pilot/remove',async(req,reply)=>{
      const user=await current(req);
      await forget?.(user.id);
      await db.transaction(async tx=>{
        await tx.query('DELETE FROM hcs_users WHERE id=$1',[user.id]);
        await tx.query('DELETE FROM hcs_audit WHERE actor=$1',[user.id]);
      });
      reply.clearCookie(name,options);
      return {ok:true};
    });
    return app;
  }
  if(operations)operationsRoutes(app,{db,current,seal,open,limit,operations});
  app.post('/api/auth/start',async req=>{
    const {kind,pin}=req.body;
    let phone=String(req.body.phone||'').trim().replace(/^0/,'+234');
    const email=String(req.body.email||'').trim().toLowerCase();
    const byEmail=!!operations&&kind==='login';
    if(privateTest&&(email!==req.fixture.email||(!byEmail&&phone!==req.fixture.phone)))fail(400,'Use your assigned test contacts.');
    if(!['signup','login','recover'].includes(kind)||!byEmail&&!/^\+234[789]\d{9}$/.test(phone))fail();
    if((kind!=='login'||byEmail)&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))fail();
    if(board && ((!byEmail&&!phone.startsWith('+234800000')) || ((kind!=='login'||byEmail)&&!email.endsWith('@example.test'))))
      fail(400,'Use a test number starting 0800000 and an @example.test email.');
    await limit('start'+(byEmail?email:phone),board?25:6);
    if(kind!=='login')await limit('mail'+email,board?25:6);
    const user=byEmail?await one(db,'SELECT id,pin_hash,email_key,version,contact FROM hcs_users WHERE email_key=$1',[hash('email',email)]):await one(db,'SELECT id,pin_hash,email_key,version FROM hcs_users WHERE phone_key=$1',[hash('phone',phone)]);
    if(kind==='login'){
      if(typeof pin!=='string'||pin.length>256||(!operations&&!/^\d{6}$/.test(pin)))wrong();
      if(!await verify(pin,user?.pin_hash)){await audit(db,user?.id??null,'login.denied');wrong()}
    }
    if(byEmail)phone=open(user.contact,user.id).phone;
    const sms=otp(),mail=kind==='login'?'':otp();
    const allowed=kind!=='recover'||user?.email_key===hash('email',email);
    const token=await store(kind,{phone,email,sms,mail,allowed,user:user?.id,version:user?.version});
    if(!board && !privateTest && allowed){
      try{await deliver({kind,phone,sms,...(mail?{email,mail}:{})})}
      catch{await db.query('DELETE FROM hcs_challenges WHERE token=$1',[hash('challenge',token)]); fail(503,'Code delivery unavailable. Try again.')}
    }
    return {token,...(board||privateTest?{test:{sms,mail}}:{})};
  });
  app.post('/api/auth/finish',async(req,reply)=>{
    const {token,sms,mail='',pin}=req.body;
    if(typeof token!=='string'||typeof sms!=='string'||typeof mail!=='string')fail();
    const key=hash('challenge',token);
    const result=await db.transaction(async tx=>{
      const row=await one(tx,`UPDATE hcs_challenges SET tries=tries+1 WHERE token=$1
        AND kind IN ('login','signup','recover') AND expires>now() AND tries<5 RETURNING payload,kind`,[key]);
      if(!row)return;
      const data=open(row.payload,token);
      if(privateTest&&data.email!==req.fixture.email)fail(403);
      const equal=(a,b)=>timingSafeEqual(Buffer.from(hash('otp',a)),Buffer.from(hash('otp',b)));
      if(!equal(data.sms,sms)||!equal(data.mail,mail)||!data.allowed){
        await audit(tx,data.user??null,'code.denied');return;
      }
      if(row.kind!=='login'&&operations&&(typeof pin!=='string'||[...pin].length<15||pin.length>256))fail(400,'Use a password of 15 to 256 characters.');
      if(row.kind!=='login'&&!operations&&!validPin(pin))fail(400,'Choose six digits without repeated or sequential patterns.');
      await tx.query('DELETE FROM hcs_challenges WHERE token=$1',[key]);
      let user=data.user;
      if(row.kind==='signup'){
        user=randomUUID();
        const {phone,email}=data;
        const created=await one(tx,`INSERT INTO hcs_users(id,phone_key,email_key,contact,pin_hash)
          VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id`,
          [user,hash('phone',phone),hash('email',email),seal({phone,email},user),await pinHash(pin)]);
        if(!created)return 'duplicate';
        await audit(tx,user,'account.registered');
      }else{
        const owner=await one(tx,'SELECT version FROM hcs_users WHERE id=$1 FOR UPDATE',[user]);
        if(owner?.version!==data.version)return;
        if(row.kind==='recover'){
          await tx.query('UPDATE hcs_users SET pin_hash=$1,version=version+1 WHERE id=$2',[await pinHash(pin),user]);
          await tx.query('DELETE FROM hcs_sessions WHERE owner=$1',[user]);
          await tx.query('DELETE FROM hcs_passkeys WHERE owner=$1',[user]);
          await audit(tx,user,'account.recovered');
          return 'reset';
        }
      }
      return issue(tx,req,user);
    });
    if(!result)wrong();
    if(result==='duplicate')fail(409,'Unable to register. Try sign in or account recovery.');
    if(result==='reset'){reply.clearCookie(name,options);return {reset:true}}
    return setSession(reply,result);
  });
  app.post('/api/auth/logout',async(req,reply)=>{
    const row=await one(db,'DELETE FROM hcs_sessions WHERE token=$1 RETURNING owner',[sessionKey(req)]);
    if(row)await audit(db,row.owner,'session.closed');
    reply.clearCookie(name,options);
    return {ok:true};
  });
  app.get('/api/account',async req=>{
    const user=await current(req);
    const {phone,email}=open(user.contact,user.id);
    const sessions=(await db.query(`SELECT id,device,seen FROM hcs_sessions WHERE owner=$1
      AND expires>now() AND seen>now()-interval '20 minutes' ORDER BY seen DESC`,[user.id])).rows;
    const keys=(await db.query('SELECT credential,created FROM hcs_passkeys WHERE owner=$1',[user.id])).rows;
    const checks=board?(await db.query('SELECT method,status,created FROM hcs_sandbox_checks WHERE owner=$1 ORDER BY created DESC LIMIT 5',[user.id])).rows:[];
    return {operations:!!operations,phone:phone.slice(-4),email:email[0]+'•••@'+email.split('@')[1],role:user.role,sid:user.sid,sessions,keys,checks,board:board||privateTest,fixture:req.fixture,sandbox:functional||!!sandbox};
  });
  app.post('/api/account/revoke',async req=>{
    const owner=await current(req);
    const {id,kind}=req.body;
    if(typeof id!=='string'||!['session','passkey'].includes(kind))fail();
    await db.transaction(async tx=>{
      if(kind==='session')await tx.query('DELETE FROM hcs_sessions WHERE owner=$1 AND id::text=$2',[owner.id,id]);
      else await tx.query('DELETE FROM hcs_passkeys WHERE owner=$1 AND credential=$2',[owner.id,id]);
      await audit(tx,owner.id,kind+'.revoked');
    });
    return {ok:true};
  });
  app.get('/api/staff/audit',async req=>{
    const user=await current(req);
    if(user.role!=='reviewer')fail(403,'Staff access required.');
    await audit(db,user.id,'audit.viewed');
    return (await db.query('SELECT event,created,left(subject::text,8) AS subject,left(actor::text,8) AS account FROM hcs_audit ORDER BY id DESC LIMIT 50')).rows;
  });
  if(board && sandbox)app.post('/api/account/sandbox',async req=>{
    const user=await current(req);
    const {method,consent}=req.body;
    if(!['bvn','nin'].includes(method)||consent!==true)fail();
    await limit('bytid'+user.id,8);
    const id=randomUUID();
    await db.query("INSERT INTO hcs_sandbox_checks(id,owner,method,status) VALUES($1,$2,$3,'pending')",[id,user.id,method]);
    let status='unavailable';
    try{
      const data={method,consent,reference:id,number:'00000000001'};
      const lookup=await sandbox.lookup({...data,reference:id+'-lookup'});
      if(lookup==='verified'){
        const session=await sandbox.begin(data);
        await sandbox.simulate(session.id,'passed');
        status=await sandbox.finish({...data,id:session.id});
      }else status=lookup;
    } catch {status='unavailable'}
    await db.query('UPDATE hcs_sandbox_checks SET status=$1 WHERE id=$2',[status,id]);
    await audit(db,user.id,'sandbox.'+status);
    return {status};
  });
  if(!privateTest)passkeys(app,{origin,rpID:site.hostname,db,current,store,hash,open,issue,setSession,limit});
  return app;
}
