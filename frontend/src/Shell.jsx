import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './auth'
import SiteFooter from './components/SiteFooter'
import { Crest } from './ui'

const ROLE_LABEL = { designer: 'Designer', reviewer: 'Reviewer', marketing: 'Marketing' }

export default function Shell() {
  const { user, logout, can } = useAuth()
  const [counts, setCounts] = useState({ unread: 0, pending: 0 })
  const [open, setOpen] = useState(false)
  const loc = useLocation()

  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])

  useEffect(() => {
    setOpen(false)
    api.dashboard().then((d) => setCounts({ unread: d.stats.unread, pending: d.stats.pending })).catch(() => {})
  }, [loc.pathname])

  const nav = [
    { to: '/', label: 'Overview', end: true },
    { to: '/projects', label: 'Projects' },
    can('viewPending') && { to: '/reviews', label: 'Review Queue', badge: counts.pending },
    { to: '/approved', label: 'Approved Changes' },
    { to: '/notifications', label: 'Notifications', badge: counts.unread },
    { to: '/settings', label: 'Settings' },
  ].filter(Boolean)

  const sidebar = (
    <aside className="flex flex-col h-full w-[248px] bg-forest text-ivory">
      <div className="px-6 pt-7 pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Crest org={user.org} light />
          <div className="min-w-0">
            <div className="font-serif text-[19px] leading-5 text-ivory">Change Desk</div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-gold-light mt-1 truncate">{user.org.name}</div>
          </div>
        </div>
      </div>
      <nav aria-label="Main" className="flex-1 py-5">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => `flex items-center justify-between mx-3 px-3 py-2.5 text-[14px] rounded-[2px] border-l-2 transition-colors ${isActive ? 'bg-white/10 border-gold text-ivory font-semibold' : 'border-transparent text-ivory/75 hover:text-ivory hover:bg-white/5'}`}>
            <span>{n.label}</span>
            {n.badge > 0 && <span className="min-w-[22px] h-[20px] px-1.5 inline-flex items-center justify-center text-[11px] font-semibold bg-gold text-forest rounded-[2px] tnum">{n.badge}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="px-6 py-5 border-t border-white/10 text-[13px]">
        <div className="text-ivory font-semibold">{user.full_name}</div>
        <div className="text-ivory/75">{ROLE_LABEL[user.role]} · {user.department}</div>
        <button onClick={logout} className="mt-3 text-gold-light hover:text-ivory underline-offset-4 hover:underline">Sign out</button>
      </div>
    </aside>
  )

  return (
    <div className="min-h-screen flex">
      <a href="#content" className="skip-link">Skip to content</a>
      <div className="hidden lg:block fixed inset-y-0 left-0">{sidebar}</div>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>{sidebar}</div>
          <div className="flex-1 bg-[rgba(31,30,27,.45)]" />
        </div>
      )}
      <div className="flex-1 lg:ml-[248px] min-w-0">
        <header className="lg:hidden flex items-center justify-between px-5 h-14 bg-forest text-ivory">
          <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="text-[22px] leading-none w-11 h-11 -ml-3 inline-flex items-center justify-center">≡</button>
          <span className="font-serif text-[18px]">Change Desk</span>
          <NavLink to="/notifications" className="text-[13px] text-gold-light">Alerts{counts.unread ? ` (${counts.unread})` : ''}</NavLink>
        </header>
        <main id="content" tabIndex={-1} className="max-w-[1200px] mx-auto px-5 sm:px-10 py-10 outline-none"><Outlet context={{ refreshCounts: () => api.dashboard().then((d) => setCounts({ unread: d.stats.unread, pending: d.stats.pending })) }} /></main>
        <SiteFooter className="max-w-[1200px] mx-auto px-5 sm:px-10 pb-10 pt-6 border-t border-hairline" />
      </div>
    </div>
  )
}
