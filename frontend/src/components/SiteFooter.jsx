import { Link } from 'react-router-dom'

export const LEGAL_LINKS = [
  ['/terms', 'Terms'],
  ['/privacy', 'Privacy'],
  ['/cookies', 'Cookies'],
  ['/cookie-preferences', 'Preferences'],
  ['/accessibility', 'Accessibility'],
  ['/copyright', 'Copyright & licences'],
  ['/contact', 'Contact & support'],
]

/** Persistent footer: legal links on every public and signed-in page. `tone` adapts to dark panels. */
export default function SiteFooter({ tone = 'light', className = '' }) {
  const dark = tone === 'dark'
  return (
    <footer className={`text-[12.5px] ${dark ? 'text-ivory/75' : 'text-ink-muted'} ${className}`}>
      <nav aria-label="Legal and support">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {LEGAL_LINKS.map(([to, label]) => (
            <li key={to}>
              <Link to={to} className={`underline-offset-4 hover:underline ${dark ? 'hover:text-ivory' : 'hover:text-forest'}`}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className={`mt-3 ${dark ? 'text-ivory/70' : 'text-ink-faint'}`}>
        © {new Date().getFullYear()} Project Change Desk · Built for the FUTÉ developer assessment · Synthetic data only
      </p>
    </footer>
  )
}
