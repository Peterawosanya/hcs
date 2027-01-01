import {readFile,readdir,lstat} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const types={'.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpeg':'image/jpeg'};

export async function servePlatform(app,root=fileURLToPath(new URL('../platform.local',import.meta.url))){
  const assets=join(root,'assets');
  if(!(await lstat(assets)).isDirectory())throw Error('Invalid asset directory');
  const index=join(root,'index.html');
  if(!(await lstat(index)).isFile())throw Error('Missing customer entry');
  const html=await readFile(index);
  for(const path of ['/','/login','/signup','/recover','/app','/admin']){
    app.get(path,(_,reply)=>reply.type('text/html; charset=utf-8').header('Cache-Control','no-store').send(html));
  }
  // Register only build artifacts. Never resolve a request path against the filesystem.
  const register=(url,file,type)=>app.get(url,async(_,reply)=>reply.type(type).send(await readFile(file)));
  const logo=join(root,'heritage-logo.jpeg');
  if((await lstat(logo)).isFile())register('/heritage-logo.jpeg',logo,types['.jpeg']);
  for(const item of await readdir(assets,{withFileTypes:true})){
    const type=types[extname(item.name)];
    if(item.isFile()&&type&&/^[a-z0-9_-][a-z0-9_.-]*$/i.test(item.name))
      register('/assets/'+item.name,join(assets,item.name),type);
  }
}
