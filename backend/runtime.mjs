import {postgres} from './db.mjs';
import {timingSafeEqual} from 'node:crypto';

const preview=env=>env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='dev/execution-09-11';

export function runtimeUrl(env){
  const hosted=!!(env.VERCEL_ENV||env.VERCEL);
  if(hosted&&env.HCS_ENABLE_PLATFORM==='yes'){
    const privileged=/(?:^|_)(?:POSTGRES_(?:URL(?:_NON_POOLING|_NO_SSL)?|PRISMA_URL|PASSWORD)|DATABASE_URL|SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY)$/;
    if(Object.keys(env).some(k=>k!=='HCS_RUNTIME_DATABASE_URL'&&env[k]&&privileged.test(k)))
      throw Error('Isolate runtime credentials before enabling onboarding');
    if([env.HCS_READINESS_TOKEN,env.BYTID_LIVE_KEY,env.RESEND_API_KEY,env.TERMII_API_KEY,env.OTP_RELAY_TOKEN]
      .some(key=>key&&key===env.HCS_MASTER_KEY))throw Error('Dedicated master key required');
  }
  const value=env.HCS_RUNTIME_DATABASE_URL||(!hosted&&(env.DATABASE_URL||env.POSTGRES_URL));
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
  }catch{return Response.json(test?{synthetic:'failed',onboarding:false}:{database:'unavailable',onboarding:false},{status:503,headers})}
}