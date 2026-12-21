import { useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { Button, Crest, Field, inputCls, PageHeader, Panel, toast } from '../ui'

export default function Settings() {
  const { user, can, refresh } = useAuth()
  const org = user.org
  const editable = can('editSettings')
  const [form, setForm] = useState({
    name: org.name, monogram: org.branding?.monogram || '', accent_hex: org.branding?.accent_hex || '#1F3A2E',
    tagline: org.branding?.tagline || '', require_comment_on_reject: !!org.settings?.require_comment_on_reject,
    ai_daily_limit: org.settings?.ai_daily_limit ?? 50,
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const save = async (e) => {
    e.preventDefault(); setError('')
    if (!/^#[0-9A-Fa-f]{6}$/.test(form.accent_hex)) return setError('Accent colour must be a hex value such as #1F3A2E.')
    setBusy(true)
    try { await api.updateOrg({ ...form, ai_daily_limit: Number(form.ai_daily_limit) }); await refresh(); toast('Organisation settings saved.') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader eyebrow="Organisation" title="Settings" meta={editable ? 'Branding and approval rules for your organisation.' : 'Read-only. Only reviewers may change organisation settings.'} />
      <form onSubmit={save} className="grid lg:grid-cols-2 gap-8 items-start">
        <fieldset disabled={!editable} className="contents">
          <Panel title="Identity & branding">
            <div className="flex items-center gap-4 mb-6 p-4 bg-forest rounded-[2px]">
              <Crest org={{ name: form.name, branding: { monogram: form.monogram, accent_hex: form.accent_hex } }} size={48} light />
              <div><div className="font-serif text-[22px] text-ivory">{form.name}</div><div className="text-[12px] text-gold-light italic">{form.tagline}</div></div>
            </div>
            <div className="space-y-4">
              <Field label="Organisation name"><input className={inputCls} value={form.name} onChange={set('name')} maxLength={120} /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Monogram"><input className={inputCls} value={form.monogram} onChange={set('monogram')} maxLength={2} /></Field>
                <Field label="Accent colour"><input className={`${inputCls} font-mono`} value={form.accent_hex} onChange={set('accent_hex')} /></Field>
              </div>
              <Field label="Tagline"><input className={inputCls} value={form.tagline} onChange={set('tagline')} maxLength={120} /></Field>
            </div>
          </Panel>
          <Panel title="Approval rules">
            <div className="space-y-5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1 accent-forest" checked={form.require_comment_on_reject} onChange={set('require_comment_on_reject')} />
                <span><span className="font-semibold text-[14px]">Require a comment on rejection</span><span className="block text-[13px] text-ink-muted">Enforced by the server, not just this form.</span></span>
              </label>
              <Field label="Daily AI comparison limit" hint="Caps AI (Groq) spend per organisation per day.">
                <input type="number" min={1} max={1000} className={`${inputCls} w-32`} value={form.ai_daily_limit} onChange={set('ai_daily_limit')} />
              </Field>
              <div className="pt-4 border-t border-hairline text-[13px] text-ink-muted">
                Organisations are onboarded from <span className="font-mono text-[12px]">backend/config/organisations.json</span> or
                {' '}<span className="font-mono text-[12px]">python -m app.cli onboard</span>. One codebase serves every organisation.
              </div>
              {error && <div role="alert" className="text-[14px] text-burgundy border-l-[3px] border-burgundy bg-burgundy-50 px-3 py-2">{error}</div>}
              {editable && <Button type="submit" loading={busy}>Save settings</Button>}
            </div>
          </Panel>
        </fieldset>
      </form>
    </>
  )
}
