import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Button, Field, inputCls } from '../ui'

const DEMO = [
  ['Alpha Designer', 'designer@alpha.test'],
  ['Alpha Reviewer', 'reviewer@alpha.test'],
  ['Alpha Marketing', 'marketing@alpha.test'],
  ['Beta Reviewer', 'reviewer@beta.test'],
]

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) return setError('Enter your email and password.')
    setBusy(true)
    try { await login(email.trim(), password); nav('/') } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[45%_55%]">
      <div className="bg-forest text-ivory px-10 py-10 lg:px-16 lg:py-16 flex flex-col justify-between">
        <div className="text-[11px] uppercase tracking-[0.18em] text-gold">FUTÉ · Technology &amp; Product</div>
        <div className="my-10 lg:my-0">
          <h1 className="font-serif text-ivory text-[44px] lg:text-[64px] leading-[1.02] font-medium">Project<br />Change Desk</h1>
          <div className="w-16 h-px bg-gold my-6" />
          <p className="font-serif italic text-[22px] text-ivory/80 max-w-sm">Revisions, reviewed with care.</p>
        </div>
        <div className="text-[12px] text-ivory/50 leading-relaxed">
          Design uploads a revised brief · AI identifies the changes ·<br className="hidden lg:block" /> an authorised reviewer decides · departments are informed.
          <div className="mt-2 uppercase tracking-[0.14em] text-[10px]">Synthetic demonstration data only</div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12 bg-ivory">
        <div className="w-full max-w-[400px]">
          <h2 className="text-[32px]">Sign in</h2>
          <div className="gold-rule mt-2 mb-8" />
          <form onSubmit={submit} className="space-y-5" noValidate>
            <Field label="Email"><input className={inputCls} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label="Password"><input className={inputCls} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            {error && <div role="alert" className="text-[14px] text-burgundy border-l-[3px] border-burgundy bg-burgundy-50 px-3 py-2">{error}</div>}
            <Button type="submit" loading={busy} className="w-full">Sign in</Button>
          </form>

          <div className="mt-10">
            <div className="label-caps mb-3">Demonstration accounts</div>
            <div className="border-t border-rule">
              {DEMO.map(([name, mail]) => (
                <button key={mail} type="button" onClick={() => { setEmail(mail); setError('') }}
                  className="w-full flex justify-between items-center py-2.5 border-b border-hairline text-left hover:bg-rowhover px-1 text-[14px]">
                  <span className="font-semibold text-ink">{name}</span>
                  <span className="font-mono text-[12px] text-ink-muted whitespace-nowrap">{mail}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-ink-faint">Selecting an account fills the email only. Passwords are shared separately.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
