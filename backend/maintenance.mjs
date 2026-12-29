import {postgres} from './db.mjs';
const db=postgres(process.env.DATABASE_URL||process.env.POSTGRES_URL,process.env.PG_CA);
try{
  await db.transaction(async tx=>{
    await tx.query('DELETE FROM hcs_challenges WHERE expires<=now() OR tries>=5');
    await tx.query('DELETE FROM hcs_credit_reviews WHERE expires<=now()');
    await tx.query("UPDATE hcs_identity SET link=NULL,state='expired' WHERE expires<=now() AND state='pending'");
    await tx.query("UPDATE hcs_identity SET state='review' WHERE consented<now()-interval '10 minutes' AND state='starting'");
    await tx.query('DELETE FROM hcs_limits WHERE expires<=now()');
    await tx.query("DELETE FROM hcs_sessions WHERE expires<=now() OR seen<=now()-interval '20 minutes'");
  });
}finally{await db.close()}