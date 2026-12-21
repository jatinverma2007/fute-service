import { Link, useLocation } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'
import { usePageTitle } from '../ui'

function Body({ home }) {
  const { pathname } = useLocation()
  return (
    <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-10 items-end py-6">
      <div className="font-serif text-forest leading-none text-[clamp(6rem,14vw,11rem)] tnum" aria-hidden="true">404</div>
      <div className="pb-4">
        <div className="label-caps text-gold-ink mb-2">Not found</div>
        <h1 className="t-title">There is no page at this address.</h1>
        <p className="mt-4 text-[16px] text-ink-muted max-w-[46ch]">
          <span className="font-mono text-[13px] bg-cream px-1.5 py-0.5 rounded-[2px] break-all">{pathname}</span> doesn't match anything in Project Change Desk.
          If you followed a link to a project or change, it may belong to another organisation.
        </p>
        <Link to={home.to} className="mt-8 inline-flex h-10 px-[18px] items-center bg-forest text-ivory text-[14px] font-semibold rounded-[2px] hover:bg-forest-700">{home.label}</Link>
      </div>
    </div>
  )
}

/** Inside the signed-in shell. */
export default function NotFound() {
  usePageTitle('Page not found')
  return <Body home={{ to: '/', label: 'Return to the overview' }} />
}

/** For visitors who are not signed in. */
export function PublicNotFound() {
  usePageTitle('Page not found')
  return <PublicLayout><Body home={{ to: '/login', label: 'Go to sign in' }} /></PublicLayout>
}
