import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';

// Fixed synthetic scenarios only. No live credentials or caller-supplied BVNs.
const key=parseEnv(await readFile(new URL('../.env.bytid.local',import.meta.url),'utf8')).BYTID_SANDBOX_KEY;
if(!key?.startsWith('uvk_test_'))throw Error('Sandbox key required');
for(const [suffix,expected] of [['01','verified'],['00','not_found'],['99','failed']]){
  const reference='hcs-test-'+randomUUID();
  const response=await fetch('https://api.bytid.com/v1/credit/history',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({reference,id_number:'000000000'+suffix,consent:true})
  });
  const result=await response.json();
  const d=result.data;
  const valid=d?.reference===reference&&d?.environment==='test'&&d?.type==='credit_history'&&
    d?.status===expected&&(expected!=='verified'||Array.isArray(d.data?.bureaus));
  console.log({expected,http:response.status,matched:valid,hasReport:!!d?.data?.bureaus,zeroCharge:d?.amount_charged===0});
  if(!valid)process.exitCode=1;
}