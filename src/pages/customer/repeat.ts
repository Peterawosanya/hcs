import type {Transaction} from '@/data/types';
export const beneficiaries = [
  { name: 'Adewale Sam', bank: 'GTBank', account: '0123456789' },
  { name: 'Mama Nkechi Ventures', bank: 'Access Bank', account: '0987654321' },
  { name: 'Kudi Express', bank: 'Kuda MFB', account: '2011223344' },
];
export function repeatOptions(activity:Transaction[]) {
  const options = new Map<string,string>();
  for (const t of activity) {
    if (t.type !== 'debit' || t.status !== 'successful') continue;
    const person = beneficiaries.findIndex(b=>t.narration === 'Transfer to '+b.name);
    if (t.channel==='transfer' && person>=0 && !options.has(t.narration))
      options.set(t.narration,'/app/transfers?repeat='+encodeURIComponent(t.id));
    if (t.channel==='bill' && !options.has(t.narration))
      options.set(t.narration,'/app/payments?repeat='+encodeURIComponent(t.id));
  }
  return Array.from(options).slice(0,3);
}
