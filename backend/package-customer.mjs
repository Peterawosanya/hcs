// Run from a clean build. Copy explicitly listed artifacts, never the workspace or env files.
import {mkdir,mkdtemp,copyFile,readdir,lstat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const base=fileURLToPath(new URL('../',import.meta.url));
const output=join(base,'customer-releases.local');
await mkdir(output,{recursive:true});
const release=await mkdtemp(join(output,'release-'));
await mkdir(join(release,'backend'));
await mkdir(join(release,'platform.local','assets'),{recursive:true});
async function include(path){
  const src=join(base,path);
  if(!(await lstat(src)).isFile())throw Error('Expected a regular artifact');
  await copyFile(src,join(release,path));
}
for(const name of ['package.json','package-lock.json','index.mjs','private-pilot.mjs','functional.mjs','api.mjs','credit.mjs','db.mjs',
  'delivery.mjs','email-pilot.mjs','identity.mjs','operations.mjs','passkeys.mjs','runtime.mjs',
  'security.mjs','service.mjs','web.mjs'])await include('backend/'+name);
await mkdir(join(release,'server'));
await include('server/bytid.mjs');
await include('platform.local/index.html');
await include('platform.local/heritage-logo.jpeg');
for(const name of await readdir(join(base,'platform.local/assets'))){
  if(!/^[a-z0-9_-][a-z0-9_.-]*\.(js|css|woff2|svg|png|webp|jpeg)$/i.test(name))throw Error('Unexpected release artifact');
  await include('platform.local/assets/'+name);
}
console.log(release);
