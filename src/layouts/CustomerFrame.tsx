import { useState } from 'react'
import { Link, NavLink, Outlet, useSearchParams } from 'react-router-dom'
import { Bell, Moon, Sun, House, Landmark, TrendingUp, ArrowLeftRight, UserRound, Fingerprint } from 'lucide-react'
import { demoCustomer } from '@/data/customerDemo'
import './customer.css'

const tabs = [
  ['', 'Home', House], ['loans','Loans',Landmark], ['move','Move',ArrowLeftRight],
  ['invest','Invest',TrendingUp], ['profile','Profile',UserRound]
] as const

function Brand(){
  return <Link className="wordmark" to="/"><span>H</span> Heritage</Link>
}

type Theme = { dark:boolean; toggle:()=>void }
function Surface({children,theme}:{children:React.ReactNode;theme?:Theme}){
  const [localDark,setDark]=useState(()=>localStorage.getItem('heritage-theme')==='dark')
  const dark=theme?.dark ?? localDark
  return <div className={dark?'bank night':'bank'}>
    <header><Brand/><small>{import.meta.env.DEV && "Test data"}</small>
      <nav>{tabs.map(([path,label,Icon])=><NavLink key={label} end to={path?'/app/'+path:'/app'}><Icon size={18}/>{label}</NavLink>)}</nav>
      <button aria-label="Dark mode" aria-pressed={dark} onClick={theme?.toggle ?? (()=>{
        localStorage.setItem('heritage-theme',dark?'light':'dark')
        setDark(!dark)
      })}>{dark?<Sun/>:<Moon/>}</button>
      <Link aria-label="Notifications" to="/app/notifications"><Bell/></Link>
      <Link aria-label="Profile" className="avatar" to="/app/profile">{import.meta.env.PROD ? "H" : demoCustomer.name.split(' ').map(n=>n[0]).join('')}</Link>
    </header>
    <main>{children}</main>
    <footer><Link to="/app/accounts">Accounts</Link><Link to="/app/savings">Savings</Link><Link to="/app/transactions">Activity</Link></footer>
  </div>
}

export function CustomerFrame(theme:Theme){
  return <Surface theme={theme}><Outlet/></Surface>
}

const steps:Record<string,[string,string,...[string,string][]]>={
  login:['Welcome back','Sign in as demo@example.test',['Preview passkey sign-in','passkey'],['Register','register'],['Recover account','recover'],['Explore demo','home']],
  passkey:['Use a passkey','Your device would ask for a fingerprint, face or PIN to sign a WebAuthn challenge.',['Simulate sign-in','home']],
  register:['Create an account','Use demo@example.test as your contact address.',['Send sample code','code']],
  code:['Confirm your email','Sample email code • 123456',['Use sample code','verify']],
  recover:['Recover access','Request a recovery check for demo@example.test.',['Preview recovery','reset']],
  reset:['Restore access','After recovery checks, register a replacement passkey and revoke previous sessions.',['Simulate reset','login']],
  verify:['Verify identity','Choose a sample identity check. Bytid sandbox integration is pending.',['Use sample BVN','face'],['Use sample NIN','face']],
  face:['Face verification','A camera check would compare your face with the selected identity record. No camera will open.',['Simulate match','enrol'],['Simulate mismatch','retry']],
  retry:['Unable to match','Check your identity details before trying again.',['Try again','verify']],
  enrol:['Set up a passkey','Your device would create a credential for Heritage.',['Simulate setup','home']]
}
export function Access(){
  const [params]=useSearchParams()
  const key=params.get('step')||'login'
  const [title,body,...actions]=Object.prototype.hasOwnProperty.call(steps,key)?steps[key]:steps.login
  return <Surface><section className="panel access">
    <Fingerprint size={40} color="#ff721a"/><h1>{title}</h1><p>{body}</p>
    {actions.map(([label,path])=><Link key={label} to={path==='home'?'/app':'/access?step='+path}>{label}</Link>)}
    {key!=='login'&&<Link to="/access">Back to sign-in</Link>}
    <p>Preview only. No credentials or identity data collected.</p>
  </section></Surface>
}
