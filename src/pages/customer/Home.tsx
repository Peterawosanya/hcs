import {repeatOptions} from './repeat'
import {useState} from 'react'
import {useCustomer} from './useCustomer'
import {total} from './model'
import {Link} from 'react-router-dom'
import {ArrowDownLeft,ArrowUpRight,Eye,EyeOff,Copy,Receipt,Send,ChevronRight} from 'lucide-react'
import {useApp} from '@/context/AppContext'
import {demoCustomer} from '@/data/customerDemo'
import {formatDate,relativeTime} from '@/lib/format'

const actions=[['Transfer',Send,'transfers'],['Deposit',ArrowDownLeft,'wallet'],['Withdraw',ArrowUpRight,'wallet?flow=withdraw'],['Bills',Receipt,'payments']] as const

export default function Home(){
  const {simulatedBalance,toast}=useApp()
  const {hidden,setHidden:hide,money,activity,goals,schedule,next,remaining}=useCustomer()
  const [forecast,setForecast]=useState(false)
  const showFixtures=(import.meta.env.DEV || __BOARD_DEMO__)
  const now=new Date()
  const monthly=activity.filter(t=>t.status==='successful' && new Date(t.createdAt).getMonth()===now.getMonth() && new Date(t.createdAt).getFullYear()===now.getFullYear())
  const sum=(type:string)=>total(monthly.filter(t=>t.type===type))
  const principal=total(schedule)
  const paid=principal-remaining
  async function copy(){
    try{
      await navigator.clipboard.writeText(demoCustomer.accountId)
      toast('success','Account number copied')
    }catch{toast('error','Copy unavailable')}
  }
  return <>
    <h1>{showFixtures?'Hello, '+demoCustomer.name.split(' ')[0]:'Welcome'}<em>.</em></h1>
    <div className="overview">
      <section className="panel balance">
        <svg aria-hidden="true" viewBox="0 0 400 320">
          {Array.from({length:58},(_,i)=><ellipse key={i} cx="245" cy="157" rx="186" ry="82" transform={'rotate('+i*2.6+' 245 157)'}/>)}
        </svg>
        {showFixtures ? <><button onClick={()=>hide(!hidden)}>{forecast?'After next payment · Estimate':'Available balance'} {hidden?<EyeOff/>:<Eye/>}</button>
        <strong>{money(simulatedBalance-(forecast && next ? next.amount : 0))}</strong>
        <button aria-label="Copy account number" onClick={copy}>{demoCustomer.accountId}<Copy/></button>
        {next && <button className="forecast" onClick={()=>setForecast(!forecast)}>{forecast?"Show available balance":"After next payment →"}</button>}</> : <><p>Available balance</p><strong>—</strong><p>Account services are not connected yet.</p></>}
        <div className="actions">{actions.map(([label,Icon,path])=><Link key={label} to={'/app/'+path}><Icon/>{label}</Link>)}</div>
      </section>
      <section className="panel credit">
        <h2>Credit <Link to="/app/loans">Manage <ChevronRight/></Link></h2>
        {showFixtures ? <><p>Outstanding balance</p><b>{money(remaining)}</b>
        <progress max={principal||1} value={paid} aria-label="Loan repaid"/>
        {next?<><p>Next payment · {formatDate(next.due)}</p>
        <Link className="repayLink" to="/app/loans">Repay {money(next.amount)} <ArrowUpRight/></Link></>:<Link to="/app/loans">Explore loans</Link>}</> : <p>Loan information is unavailable.</p>}
      </section>
      <Link className="investBanner" to="/app/invest"><span>Heritage Invest<small>4% target return · 4 months</small></span><span>Explore ↗</span></Link>
      <section className="panel activity">
        <h2>Recent activity<Link to="/app/transactions">View all <ChevronRight/></Link></h2>
        {showFixtures && !hidden && <div className="repeat">{repeatOptions(activity).map(([label,url])=><Link key={label} to={url}>↻ {label}</Link>)}</div>}
        {!showFixtures ? <p>Activity unavailable</p> : activity.slice(0,5).map(t=>{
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
        {showFixtures ? <><b>{money(goals.reduce((s,p)=>s+p.balance,0))}</b>
        {goals.map(g=><div key={g.id}>{g.name} · {Math.round(g.balance/g.target*100)}%<progress value={g.balance} max={g.target}/></div>)}
        <hr/><h2>This month</h2><p>From recent activity</p><div className="fact">Money in <strong>{money(sum("credit"))}</strong></div><div className="fact">Money out <strong>{money(sum("debit"))}</strong></div>
        <Link to="/app/accounts">View accounts →</Link></> : <p>Savings unavailable</p>}
      </section>
    </div>
  </>
}

