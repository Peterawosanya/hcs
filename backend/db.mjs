import pg from 'pg';
import {readFile} from 'node:fs/promises';

export async function migrate(db) {
  const sql=await readFile(new URL('./migrations/001.sql',import.meta.url),'utf8');
  const operations=await readFile(new URL('./migrations/002.sql',import.meta.url),'utf8');
  const protection=await readFile(new URL('./migrations/003.sql',import.meta.url),'utf8');
  await db.transaction(async tx=>{
    await tx.exec(sql);
    await tx.exec(operations);
    await tx.exec(protection);
  });
}

export function postgres(connectionString, ca) {
  if(!connectionString)throw Error('Database connection not configured');
  const url=new URL(connectionString);
  if(['require','verify-full'].includes(url.searchParams.get('sslmode')))url.searchParams.delete('sslmode');
  if(!['postgres:','postgresql:'].includes(url.protocol)||Array.from(url.searchParams.keys()).some(k=>/^(ssl|uselibpqcompat)/i.test(k)))
    throw Error('Supply DATABASE_URL without SSL overrides');
  const pool=new pg.Pool({connectionString:url.href,ssl:{rejectUnauthorized:true,...(ca?{ca}:{})},
    max:8,connectionTimeoutMillis:5000,statement_timeout:10000});
  pool.on('error',()=>console.error('Database connection interrupted'));
  return {
    query:(sql,args)=>pool.query(sql,args),
    async transaction(fn) {
      const client=await pool.connect();
      try{
        await client.query('BEGIN');
        const result=await fn({query:(sql,args)=>client.query(sql,args),exec:sql=>client.query(sql)});
        await client.query('COMMIT');
        return result;
      }catch(e){await client.query('ROLLBACK');throw e}
      finally{client.release()}
    },
    close:()=>pool.end()
  };
}