import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Bell, Moon, Sun, House, Landmark, TrendingUp, ArrowLeftRight, UserRound } from 'lucide-react'
import { HeritageLogo } from '@/components/HeritageLogo'
import { demoCustomer } from '@/data/customerDemo'
import './customer.css'

const tabs = [
  ['', 'Home', House], ['loans','Loans',Landmark], ['move','Move',ArrowLeftRight],
  ['invest','Invest',TrendingUp], ['profile','Profile',UserRound]
] as const

function Brand(){
  return <Link to="/" aria-label="Heritage Credit Solutions Limited home"><HeritageLogo className="w-20" /></Link>
}

type Theme = { dark:boolean; toggle:()=>void }
function Surface({children,theme}:{children:React.ReactNode;theme?:Theme}){
  const [localDark,setDark]=useState(()=>localStorage.getItem('heritage-theme')==='dark')
  const dark=theme?.dark ?? localDark
  return <div className={dark?'bank night':'bank'}>
    <header><Brand/><small>{(import.meta.env.DEV || __BOARD_DEMO__) && "Test data"}</small>
      <nav>{tabs.map(([path,label,Icon])=><NavLink key={label} end to={path?'/app/'+path:'/app'}><Icon size={18}/>{label}</NavLink>)}</nav>
      <button aria-label="Dark mode" aria-pressed={dark} onClick={theme?.toggle ?? (()=>{
        localStorage.setItem('heritage-theme',dark?'light':'dark')
        setDark(!dark)
      })}>{dark?<Sun/>:<Moon/>}</button>
      <Link aria-label="Notifications" to="/app/notifications"><Bell/></Link>
      <Link aria-label="Profile" className="avatar" to="/app/profile">{(import.meta.env.PROD && !__BOARD_DEMO__) ? "H" : demoCustomer.name.split(' ').map(n=>n[0]).join('')}</Link>
    </header>
    <main>{children}</main>
    <footer><Link to="/app/accounts">Accounts</Link><Link to="/app/savings">Savings</Link><Link to="/app/transactions">Activity</Link></footer>
  </div>
}

export function CustomerFrame(theme:Theme){
  return <Surface theme={theme}><Outlet/></Surface>
}
