import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import HeroModel from '../components/HeroModel'
import SiteFooter from '../components/SiteFooter'
import { Button, Field, inputCls, usePageTitle } from '../ui'

const DEMO = [
  ['Alpha Designer', 'designer@alpha.test', 'Uploads briefs, runs comparisons'],
  ['Alpha Reviewer', 'reviewer@alpha.test', 'Approves or rejects changes'],
  ['Alpha Marketing', 'marketing@alpha.test', 'Sees approved changes and alerts'],
  ['Beta Reviewer', 'reviewer@beta.test', 'A separate organisation'],
]

const STEPS = [
  ['Upload', 'Design adds the revised brief. Earlier versions are kept, never overwritten.'],
  ['Compare', 'AI lists each changed field and quotes the evidence from both versions.'],
  ['Decide', 'An authorised reviewer approves or rejects, with a comment on record.'],
  ['Inform', 'Marketing, Sales and other affected departments are alerted.'],
]

const HEADLINE = ['What changed,', 'who approved it,', 'who was told.']

export default function Login() {
  usePageTitle('Sign in')
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pwRef = useRef(null)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) return setError('Enter your email and password.')
    setBusy(true)
    try { await login(email.trim(), password); nav('/') } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  const pick = (mail) => { setEmail(mail); setError(''); pwRef.current?.focus() }

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(400px,1fr)]">
      <a href="#signin" className="skip-link">Skip to sign in</a>

      {/* ── Story panel ───────────────────────────── */}
      <section aria-labelledby="hero-title" className="relative order-2 lg:order-1 bg-forest text-ivory overflow-hidden">
        <div className="relative h-full px-6 sm:px-10 lg:px-14 py-10 lg:py-12 flex flex-col gap-8">
          <header className="flex items-baseline justify-between gap-4">
            <span className="font-serif text-[22px] text-ivory">Project Change Desk</span>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-gold-light">FUTÉ assessment build</span>
          </header>

          <h1 id="hero-title" className="t-display text-ivory max-w-[14ch] lg:max-w-none">
            {HEADLINE.map((l, i) => <span key={l} className="block overflow-hidden pb-[0.06em]"><span data-line className="block reveal-rise" style={{ animationDelay: `${100 + i * 90}ms` }}>{l}</span></span>)}
          </h1>

          <div className="grid md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-x-10 gap-y-6 items-end">
            <p data-lede style={{ animationDelay: '450ms' }} className="reveal-fade max-w-[40ch] text-[16px] leading-relaxed text-ivory/85 md:pb-10">
              Change control for real-estate project briefs. When Design revises a brief, AI finds every changed field with evidence,
              a reviewer signs it off, and only then are Marketing and Sales told.
            </p>
            <HeroModel className="md:-mr-4" />
          </div>

          <ol className="grid sm:grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-6 border-t border-white/15 pt-6 mt-auto">
            {STEPS.map(([title, text], i) => (
              <li key={title} data-step className="min-w-0 reveal-fade" style={{ animationDelay: `${650 + i * 80}ms` }}>
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[12px] text-gold-light tnum">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-serif text-[21px] text-ivory">{title}</span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-snug text-ivory/80">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Sign in ───────────────────────────────── */}
      <main id="signin" tabIndex={-1} aria-labelledby="signin-title" className="order-1 lg:order-2 bg-ivory flex flex-col outline-none">
        <div className="flex-1 flex items-center px-6 sm:px-10 lg:px-14 py-10 lg:py-12">
          <div className="w-full max-w-[400px] mx-auto lg:mx-0">
            <div className="lg:hidden mb-6 font-serif text-[22px] text-forest">Project Change Desk</div>
            <h2 id="signin-title" className="t-title">Sign in</h2>
            <p className="mt-2 text-[14px] text-ink-muted">Each account belongs to one organisation and sees only its projects.</p>
            <div className="gold-rule mt-5 mb-8" />
            <form onSubmit={submit} className="space-y-5" noValidate aria-describedby={error ? 'login-error' : undefined}>
              <Field label="Email"><input className={inputCls} type="email" name="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Password"><input ref={pwRef} className={inputCls} type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              {error && <div id="login-error" role="alert" className="text-[14px] text-burgundy border-l-[3px] border-burgundy bg-burgundy-50 px-3 py-2">{error}</div>}
              <Button type="submit" loading={busy} className="w-full">Sign in</Button>
            </form>

            <div className="mt-10">
              <h3 className="label-caps mb-3">Demonstration accounts</h3>
              <ul className="border-t border-rule">
                {DEMO.map(([name, mail, role]) => (
                  <li key={mail}>
                    <button type="button" onClick={() => pick(mail)}
                      className="group w-full grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-2.5 border-b border-hairline text-left hover:bg-rowhover px-1 min-h-[44px]">
                      <span><span className="block text-[14px] font-semibold text-ink group-hover:text-forest">{name}</span>
                        <span className="block text-[12px] text-ink-faint">{role}</span></span>
                      <span className="font-mono text-[12px] text-ink-muted whitespace-nowrap">{mail}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12px] text-ink-faint">Choosing an account fills the email only. Passwords are shared separately.</p>
            </div>
          </div>
        </div>
        <SiteFooter className="hidden lg:block px-6 sm:px-10 lg:px-14 py-6 border-t border-hairline" />
      </main>
      {/* On narrow screens the footer belongs at the very end, after the story panel */}
      <SiteFooter className="order-3 lg:hidden bg-ivory px-6 sm:px-10 py-6 border-t border-hairline" />
    </div>
  )
}
