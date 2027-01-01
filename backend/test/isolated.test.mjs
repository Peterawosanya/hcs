import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {customerServer} from '../index.mjs';

test('standalone closed customer server has no account handlers or private files',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'heritage-web-'));
  await mkdir(join(dir,'assets'));
  for(const file of ['heritage-logo.jpeg','index.html','assets/index-12.js','assets/.env','assets/source.js.map','.env'])
    await writeFile(join(dir,file),file);
  const app=await customerServer({HCS_ENABLE_PLATFORM:'no'},dir);
  t.after(async()=>{await app.close();await rm(dir,{recursive:true,force:true})});
  for(const path of ['/','/signup','/login','/recover','/app','/admin'])
    assert.equal((await app.inject(path)).body,'index.html');
  assert.equal((await app.inject('/assets/index-12.js')).body,'assets/index-12.js');
  for(const path of ['/.env','/assets/.env','/assets/source.js.map','/api/account','/api/internal/readiness'])
    assert.equal((await app.inject(path)).statusCode,404);
  assert.equal((await app.inject('/healthz')).statusCode,200);
  const closed=await app.inject('/api/health');
  assert.equal(closed.statusCode,503);
  assert.equal(closed.json().code,'PLATFORM_CLOSED');
  assert.equal((await app.inject({url:'/api/auth/start',method:'POST'})).statusCode,403);
  await assert.rejects(customerServer({},dir));
});
