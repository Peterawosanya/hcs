import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowDownLeft,ArrowUpRight,Eye,EyeOff,Copy,Receipt,Send,ChevronRight} from 'lucide-react'
import {useApp} from '@/context/AppContext'
import {demoCustomer,myLoans,mySavings,myTransactions,upcomingRepayment} from '@/data/customerDemo'
import {formatDate,formatNaira,relativeTime} from '@/lib/format'

const actions=[['Transfer',Send,'transfers'],['Deposit',ArrowDownLeft,'wallet'],['Withdraw',ArrowUpRight,'wallet'],['Bills',Receipt,'payments']] as const

export default function Home(){
  const {simulatedBalance,toast}=useApp()
  const [hidden,hide]=useState(false)
  const money=(v:number)=>hidden?'••••••':formatNaira(v)
  const loans=myLoans().filter(l=>['active','overdue'].includes(l.status))
  const total=loans.reduce((n,l)=>n+l.amount,0)
  const paid=loans.reduce((n,l)=>n+l.amountRepaid,0)
  const next=upcomingRepayment()
  async function copy(){
    try{
      await navigator.clipboard.writeText(demoCustomer.accountId)
      toast('success','Account number copied')
    }catch{toast('error','Copy unavailable')}
  }
  return <>
    <h1>Hello, {demoCustomer.name.split(' ')[0]}<em>.</em></h1>
    <div className="overview">
      <section className="panel balance">
        <svg aria-hidden="true" viewBox="0 0 400 320">
          {Array.from({length:58},(_,i)=><ellipse key={i} cx="245" cy="157" rx="186" ry="82" transform={'rotate('+i*2.6+' 245 157)'}/>)}
        </svg>
        <button onClick={()=>hide(!hidden)}>Available balance {hidden?<EyeOff/>:<Eye/>}</button>
        <strong>{money(simulatedBalance)}</strong>
        <button aria-label="Copy account number" onClick={copy}>{demoCustomer.accountId}<Copy/></button>
        <div className="actions">{actions.map(([label,Icon,path])=><Link key={label} to={'/app/'+path}><Icon/>{label}</Link>)}</div>
      </section>
      <section className="panel credit">
        <h2>Credit <Link to="/app/loans">Manage <ChevronRight/></Link></h2>
        <p>Outstanding balance</p><b>{money(total-paid)}</b>
        <progress max={total||1} value={paid} aria-label="Loan repaid"/>
        {next?<><p>Next payment · {formatDate(next.loan.nextDueDate)}</p>
        <button onClick={()=>toast('info','Simulated repayment only','No funds moved.')}>Repay {money(next.amount)} <ArrowUpRight/></button></>:<Link to="/app/loans">Explore loans</Link>}
      </section>
      <section className="panel activity">
        <h2>Recent activity<Link to="/app/transactions">View all <ChevronRight/></Link></h2>
        {myTransactions().slice(0,5).map(t=>{
          const incoming=t.type==='credit'
          return <div className="movement" key={t.id}>
            <span>{incoming?<ArrowDownLeft/>:<ArrowUpRight/>}</span>
            <div>{t.narration}<p>{relativeTime(t.createdAt)} · {t.channel}</p></div>
            <div>{incoming?'+':'−'}{money(t.amount)}<p>{t.status}</p></div>
          </div>
        })}
      </section>
      <section className="panel insights">
        <h2>Savings<Link to="/app/savings">View plans <ChevronRight/></Link></h2>
        <b>{money(mySavings().reduce((s,p)=>s+p.balance,0))}</b>
        <hr/><h2>Balance trend</h2><p>Sample week · Mon – Sun</p>
        {!hidden&&<svg viewBox="0 0 300 95">{[312000,385500,364200,402800,448000,431250,486250].map((v,i)=>
          <rect key={i} x={i*44} y={95-v/5200} width="34" height={v/5200} rx="5" fill={i===6?'#ff711a':'#9996'}><title>{formatNaira(v)}</title></rect>)}</svg>}
        <Link to="/access?step=verify">KYC Tier {demoCustomer.kycTier} · Verification preview</Link>
      </section>
    </div>
  </>
}
