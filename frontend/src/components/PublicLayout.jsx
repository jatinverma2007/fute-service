import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import SiteFooter from './SiteFooter'

/** Frame for pages readable without signing in: legal, support, 404. */
export default function PublicLayout({ children }) {
  const { user } = useAuth()
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <a href="#content" className="skip-link">Skip to content</a>
      <header className="border-b border-rule bg-paper">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-10 h-16 flex items-center justify-between gap-4">
          <Link to={user ? '/' : '/login'} className="flex items-baseline gap-3">
            <span className="font-serif text-[22px] font-semibold text-forest">Project Change Desk</span>
            <span className="hidden sm:inline label-caps text-gold-ink">FUTÉ assessment</span>
          </Link>
          <Link to={user ? '/' : '/login'} className="text-[14px] font-semibold text-forest underline-offset-4 hover:underline">
            {user ? 'Back to the desk' : 'Sign in'}
          </Link>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="flex-1 w-full max-w-[1120px] mx-auto px-5 sm:px-10 py-12 outline-none">{children}</main>
      <div className="border-t border-rule bg-paper">
        <SiteFooter className="max-w-[1120px] mx-auto px-5 sm:px-10 py-8" />
      </div>
    </div>
  )
}
