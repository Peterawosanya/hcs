import {postgres} from './db.mjs';
import {timingSafeEqual} from 'node:crypto';

const preview=env=>env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='dev/execution-09-11';

export function runtimeUrl(env){
  const value=env.HCS_RUNTIME_DATABASE_URL||env.DATABASE_URL||env.POSTGRES_URL||
    (preview(env)&&env.HERITAGE_DEVELOPMENT_POSTGRES_URL);
  let url;
  try{url=new URL(value)}catch{throw Error('Missing or invalid runtime database URL')}
  if(!/^hcs_runtime(?:\.[a-z0-9]+)?$/.test(url.username)||!url.password||
    !['postgresql:','postgres:'].includes(url.protocol)||!url.hostname||
    [...url.searchParams.keys()].some(k=>!['sslmode','pgbouncer','connection_limit'].includes(k)))
    throw Error('A dedicated runtime database credential is required');
  return value;
}

export async function checkRuntime(db){
  const {rows:[row]}=await db.query(`SELECT
    current_user='hcs_runtime' AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
    AND NOT EXISTS(SELECT FROM pg_auth_members WHERE member=pg_roles.oid)
    AND NOT has_schema_privilege(current_user,'public','CREATE')
    AND NOT has_column_privilege(current_user,'public.hcs_users','role','UPDATE,INSERT')
    AND NOT has_column_privilege(current_user,'public.hcs_users','credit_access','UPDATE,INSERT')
    AND NOT has_any_column_privilege(current_user,'public.hcs_audit','UPDATE')
    AND NOT has_table_privilege(current_user,'public.hcs_audit','DELETE,TRUNCATE')
    AND NOT has_table_privilege(current_user,'public.hcs_sandbox_checks','SELECT')
    AND has_column_privilege(current_user,'public.hcs_audit','event','INSERT')
    AND has_column_privilege(current_user,'public.hcs_users','pin_hash','INSERT')
    AND has_column_privilege(current_user,'public.hcs_users','pin_hash','UPDATE')
    AND NOT has_any_column_privilege(current_user,'public.hcs_credit_reviews','INSERT,UPDATE')
    AND NOT has_table_privilege(current_user,'public.hcs_credit_reviews','DELETE,TRUNCATE')
    AND (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace
      AND relrowsecurity AND relowner<>pg_roles.oid AND relname IN ('hcs_users','hcs_sessions',
        'hcs_challenges','hcs_limits','hcs_passkeys','hcs_audit','hcs_sandbox_checks',
        'hcs_profiles','hcs_identity','hcs_credit_reviews'))=10 AS ok
    FROM pg_roles WHERE rolname=current_user`);
  if(row?.ok!==true)throw Error('Runtime database role or schema failed validation');
  await db.query('SELECT p.owner,i.method,u.credit_access FROM public.hcs_profiles p JOIN public.hcs_identity i ON i.owner=p.owner JOIN public.hcs_users u ON u.id=p.owner LIMIT 0');
}

export async function connectRuntime(env){
  const db=postgres(runtimeUrl(env),env.PG_CA);
  try{await checkRuntime(db);return db}catch(error){await db.close();throw error}
}

export async function readiness(request,env,connect=connectRuntime){
  const headers={'cache-control':'private, no-store'};
  const auth=Buffer.from(request.headers.get('authorization')||'');
  const expected=Buffer.from('Bearer '+env.HCS_READINESS_TOKEN);
  const url=new URL(request.url);
  const test=url.pathname==='/api/internal/onboarding-test'||(url.pathname==='/api/heritage'&&url.searchParams.get('route')==='internal/onboarding-test');
  if(!preview(env)||env.HCS_ENABLE_PLATFORM!=='no'||request.method!==(test?'POST':'GET')||
    (test&&(env.HCS_ALLOW_SYNTHETIC_TEST!=='yes'||request.headers.get('origin')!==env.HCS_ORIGIN))||
    url.protocol!=='https:'||env.HCS_ORIGIN!==url.origin||
    !/^[a-f0-9]{64}$/.test(env.HCS_READINESS_TOKEN||'')||
    auth.length!==expected.length||!timingSafeEqual(auth,expected))
    return Response.json({error:'Not found'},{status:404,headers});
  try{
    const db=await connect(env);
    try{
      if(test){
        const {smoke}=await import('./preview-smoke.mjs');
        await smoke(db,env.HCS_ORIGIN);
        return Response.json({synthetic:'passed',rolledBack:true,onboarding:false},{headers});
      }
    }finally{await db.close()}
    return Response.json({database:'ready',onboarding:false},{headers});
  }catch(error){
    // Temporary private-preview diagnostics: report only bounded error classifications, never connection strings, SQL, or messages.
    const known=new Set(['28P01','28000','3D000','42501','42P01','42703','53300','57P03','ECONNREFUSED','ECONNRESET','ETIMEDOUT','ENOTFOUND','EAI_AGAIN','CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY','SELF_SIGNED_CERT_IN_CHAIN','DEPTH_ZERO_SELF_SIGNED_CERT','ERR_TLS_CERT_ALTNAME_INVALID']);
    const code=known.has(error?.code)?error.code:error?.message==='Missing or invalid runtime database URL'?'INVALID_RUNTIME_URL':error?.message==='A dedicated runtime database credential is required'?'INVALID_RUNTIME_ROLE_URL':error?.message==='Supply DATABASE_URL without SSL overrides'?'INVALID_SSL_OPTIONS':error?.message==='Runtime database role or schema failed validation'?'ROLE_SCHEMA_VALIDATION_FAILED':error?.message==='Connection terminated due to connection timeout'?'CONNECTION_TIMEOUT':'UNCLASSIFIED';
    let target='UNPARSEABLE';
    try{
      const u=new URL(env.HCS_RUNTIME_DATABASE_URL);
      const user=decodeURIComponent(u.username),password=decodeURIComponent(u.password);
      target='hostMatch='+String(u.hostname===env.HERITAGE_DEVELOPMENT_POSTGRES_POOLER_HOST)+
        '; portMatch='+String(u.port==='6543')+'; databaseMatch='+String(u.pathname==='/postgres')+
        '; userMatch='+String(user==='hcs_runtime.'+env.HERITAGE_DEVELOPMENT_SUPABASE_PROJECT_REF)+
        '; passwordPresent='+String(Boolean(password))+
        '; passwordPlaceholder='+String(/YOUR.DATABASE.PASSWORD|YOUR.PASSWORD|\[.*password.*\]/i.test(password));
    }catch{}
    const category=typeof error?.message==='string'&&/tenant or user not found/i.test(error.message)?'TENANT_OR_USER_NOT_FOUND':typeof error?.message==='string'&&/database .* does not exist/i.test(error.message)?'DATABASE_NOT_FOUND':typeof error?.message==='string'&&/authentication credentials are invalid/i.test(error.message)?'INVALID_AUTH_CREDENTIALS':'OTHER';
    console.warn('HCS 10D private readiness failed:',code,category,target);
    return Response.json(test?{synthetic:'failed',onboarding:false}:{database:'unavailable',onboarding:false},{status:503,headers});
  }
}
