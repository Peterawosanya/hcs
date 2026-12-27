import {postgres} from './db.mjs';
const db=postgres(process.env.DATABASE_URL,process.env.PG_CA);
try{
  await db.transaction(async tx=>{
    await tx.query('DELETE FROM hcs_challenges WHERE expires<=now() OR tries>=5');
    await tx.query('DELETE FROM hcs_limits WHERE expires<=now()');
    await tx.query("DELETE FROM hcs_sessions WHERE expires<=now() OR seen<=now()-interval '20 minutes'");
  });
}finally{await db.close()}
