import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {migrate} from '../db.mjs';

test('Supabase default API grants are removed, including bypass roles',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec(`CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role BYPASSRLS;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated,service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon,authenticated,service_role;
    CREATE TABLE unrelated (id int);`);
  await migrate(db);
  await migrate(db);
  const tables=await db.query("SELECT relname,relrowsecurity FROM pg_class WHERE relkind='r' AND relname LIKE 'hcs_%'");
  assert.equal(tables.rows.length,10);
  assert.ok(tables.rows.every(t=>t.relrowsecurity));
  for(const role of ['anon','authenticated','service_role']){
    await db.exec('SET ROLE '+role);
    await assert.rejects(db.query('SELECT * FROM hcs_users'),/permission denied/);
    await assert.rejects(db.query('SELECT * FROM hcs_credit_reviews'),/permission denied/);
    await assert.rejects(db.query("SELECT nextval('hcs_audit_id_seq')"),/permission denied/);
    await db.query('SELECT * FROM unrelated');
    await db.exec('RESET ROLE');
  }
  await db.query('SELECT * FROM hcs_profiles');
});