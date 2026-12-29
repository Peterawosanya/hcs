import {postgres} from './db.mjs';
import {audit,one} from './api.mjs';
const [, ,id,action]=process.argv;
if(!/^[a-f0-9-]{36}$/.test(id)||!['reviewer','credit-reviewer','revoke'].includes(action))throw Error('Expected user UUID and reviewer, credit-reviewer or revoke');
const db=postgres(process.env.DATABASE_URL||process.env.POSTGRES_URL,process.env.PG_CA);
try{
  await db.transaction(async tx=>{
    const row=await one(tx,`UPDATE hcs_users SET role=$1,credit_access=$2,version=version+1
      WHERE id=$3 AND NOT EXISTS(SELECT 1 FROM hcs_profiles WHERE owner=$3) RETURNING id`,
      [action==='revoke'?'customer':'reviewer',action==='credit-reviewer',id]);
    if(!row)throw Error('Use a dedicated staff login without a customer profile');
    await tx.query('DELETE FROM hcs_sessions WHERE owner=$1',[id]);
    await tx.query('DELETE FROM hcs_passkeys WHERE owner=$1',[id]);
    await audit(tx,id,'operator.role.'+action);
  });
}finally{await db.close()}