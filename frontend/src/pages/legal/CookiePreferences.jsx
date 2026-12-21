import { Link } from 'react-router-dom'
import PublicLayout from '../../components/PublicLayout'
import { clearPrefs, setPrefs, systemPrefersReducedMotion, usePrefs } from '../../prefs'
import { toast, usePageTitle } from '../../ui'

function Choice({ name, value, current, onChange, label, hint }) {
  const id = `${name}-${value}`
  return (
    <label htmlFor={id} className={`flex gap-3 p-4 border rounded-[2px] cursor-pointer transition-colors ${current === value ? 'border-forest bg-forest-50' : 'border-rule bg-paper hover:bg-rowhover'}`}>
      <input id={id} type="radio" name={name} value={value} checked={current === value} onChange={() => onChange(value)} className="mt-1 accent-forest" />
      <span><span className="block font-semibold text-[14px]">{label}</span><span className="block text-[13px] text-ink-muted">{hint}</span></span>
    </label>
  )
}

export default function CookiePreferences() {
  usePageTitle('Cookie & display preferences')
  const prefs = usePrefs()
  const system = systemPrefersReducedMotion()
  const save = (patch) => { setPrefs(patch); toast('Preference saved in this browser.') }

  return (
    <PublicLayout>
      <div className="max-w-[760px]">
        <div className="label-caps text-gold-ink mb-2">Your controls</div>
        <h1 className="t-title">Cookie & display preferences</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-ink-muted max-w-[60ch]">
          There is nothing here to accept or reject: Project Change Desk uses no optional cookies and no tracking. What you can control is how the
          interface moves and whether the 3D building model is drawn.
        </p>

        <section aria-labelledby="necessary" className="mt-10 border-t border-rule pt-6 grid sm:grid-cols-[200px_1fr] gap-4">
          <h2 id="necessary" className="t-section">Strictly necessary</h2>
          <div>
            <p className="text-[15px]">Your sign-in token, kept in session storage for this tab only. The application cannot work without it, so it cannot be switched off.</p>
            <p className="mt-2 text-[13px] font-semibold text-forest">Always on</p>
          </div>
        </section>

        <section aria-labelledby="optional" className="mt-8 border-t border-rule pt-6 grid sm:grid-cols-[200px_1fr] gap-4">
          <h2 id="optional" className="t-section">Analytics & marketing</h2>
          <p className="text-[15px]">None are used, so none can be enabled. If tracking is ever added, it must stay off until you opt in here.</p>
        </section>

        <section aria-labelledby="motion" className="mt-8 border-t border-rule pt-6 grid sm:grid-cols-[200px_1fr] gap-4">
          <div>
            <h2 id="motion" className="t-section">Motion</h2>
            <p className="mt-1 text-[13px] text-ink-muted">Your system currently {system ? 'asks for reduced motion' : 'allows motion'}.</p>
          </div>
          <fieldset className="grid gap-2">
            <legend className="sr-only">Motion preference</legend>
            <Choice name="motion" value="system" current={prefs.motion} onChange={(v) => save({ motion: v })} label="Follow my system setting" hint="Recommended. Uses your operating system's reduced-motion setting." />
            <Choice name="motion" value="reduce" current={prefs.motion} onChange={(v) => save({ motion: v })} label="Reduce motion" hint="No entrance animations; the building model stays still." />
            <Choice name="motion" value="full" current={prefs.motion} onChange={(v) => save({ motion: v })} label="Allow motion" hint="Subtle reveals and the slowly turning model." />
          </fieldset>
        </section>

        <section aria-labelledby="model" className="mt-8 border-t border-rule pt-6 grid sm:grid-cols-[200px_1fr] gap-4">
          <div>
            <h2 id="model" className="t-section">3D building model</h2>
            <p className="mt-1 text-[13px] text-ink-muted">Drawn with WebGL on the sign-in page, on screens at least 1024 px wide. Phones and tablets always get the still drawing.</p>
          </div>
          <fieldset className="grid gap-2">
            <legend className="sr-only">3D model preference</legend>
            <Choice name="model3d" value="on" current={prefs.model3d} onChange={(v) => save({ model3d: v })} label="Show the 3D model" hint="Loaded only after the page is ready, so it never delays sign-in." />
            <Choice name="model3d" value="off" current={prefs.model3d} onChange={(v) => save({ model3d: v })} label="Use a still drawing instead" hint="Saves battery and data; nothing else changes." />
          </fieldset>
        </section>

        <div className="mt-10 border-t border-rule pt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={() => { clearPrefs(); toast('Stored preferences erased from this browser.') }}
            className="h-10 px-[18px] border border-rule bg-paper text-[14px] font-semibold rounded-[2px] hover:bg-cream">Erase stored preferences</button>
          <Link to="/cookies" className="text-[14px] text-forest underline underline-offset-4">Read the Cookie Policy</Link>
        </div>
      </div>
    </PublicLayout>
  )
}
