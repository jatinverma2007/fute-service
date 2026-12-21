import { useCallback, useEffect, useRef, useState } from 'react'

// ── data hook ───────────────────────────────────────────────
export function useApi(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const fnRef = useRef(fn)
  fnRef.current = fn
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }))
    return fnRef.current()
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => setState({ data: null, loading: false, error }))
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load])
  return { ...state, reload: load }
}

// ── formatting ──────────────────────────────────────────────
export const fmtDate = (d) => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
export const fmtDay = (d) => d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '—'
export const fmtSize = (b) => b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`
export const chgId = (id) => `CHG-${String(id).padStart(4, '0')}`

// ── primitives ──────────────────────────────────────────────
const btnBase = 'inline-flex items-center justify-center gap-2 h-10 px-[18px] text-[14px] font-semibold rounded-[2px] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap'
const btnVariants = {
  primary: 'bg-forest text-ivory hover:bg-forest-700',
  secondary: 'bg-paper text-ink border border-rule hover:bg-cream',
  danger: 'bg-paper text-burgundy border border-burgundy hover:bg-burgundy hover:text-ivory',
  ghost: 'text-forest hover:underline underline-offset-4 px-2',
}
export function Button({ variant = 'primary', loading, children, className = '', ...props }) {
  return (
    <button className={`${btnBase} ${btnVariants[variant]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner small />}{children}
    </button>
  )
}

export function Spinner({ small }) {
  return <span className={`inline-block ${small ? 'w-3.5 h-3.5' : 'w-5 h-5'} border-[1.5px] border-current border-r-transparent rounded-full animate-spin`} aria-hidden />
}

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="label-caps block mb-1.5">{label}</span>
      {children}
      {hint && !error && <span className="block mt-1 text-[13px] text-ink-faint">{hint}</span>}
      {error && <span className="block mt-1 text-[13px] text-burgundy">{error}</span>}
    </label>
  )
}

export const inputCls = 'w-full h-[42px] px-3 bg-paper border border-rule rounded-[2px] text-[15px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-forest transition-colors'

export function Panel({ title, subtitle, action, children, className = '', bodyClass = 'p-6' }) {
  return (
    <section className={`panel ${className}`}>
      {title && (
        <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-hairline">
          <div>
            <h3 className="text-[22px] leading-7">{title}</h3>
            <div className="gold-rule mt-2" />
            {subtitle && <p className="mt-2 text-[13px] text-ink-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

export function PageHeader({ eyebrow, title, children, meta }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-5 double-rule">
      <div>
        {eyebrow && <div className="label-caps text-gold-ink mb-1">{eyebrow}</div>}
        <h1 className="text-[38px] leading-[42px]">{title}</h1>
        {meta && <div className="mt-2 text-[14px] text-ink-muted">{meta}</div>}
      </div>
      <div className="flex gap-3">{children}</div>
    </div>
  )
}

// ── status language ─────────────────────────────────────────
const STATUS = {
  pending: ['bg-gold-50 text-gold-ink', 'bg-gold', 'Pending review'],
  approved: ['bg-forest-50 text-forest', 'bg-forest', 'Approved'],
  rejected: ['bg-burgundy-50 text-burgundy', 'bg-burgundy', 'Rejected'],
  completed: ['bg-forest-50 text-forest', 'bg-forest', 'Completed'],
  failed: ['bg-burgundy-50 text-burgundy', 'bg-burgundy', 'Failed'],
  running: ['bg-gold-50 text-gold-ink', 'bg-gold', 'Running'],
}
export function StatusBadge({ status }) {
  const [cls, dot, label] = STATUS[status] || ['bg-cream text-ink-muted', 'bg-ink-faint', status]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap h-[22px] px-2 rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.1em] ${cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />{label}
    </span>
  )
}

export function UncertainBadge({ change }) {
  if (!change?.is_uncertain) return null
  const label = !change.evidence_verified ? 'Unverified' : change.impact_type === 'inferred' ? 'Inferred' : 'Uncertain'
  return (
    <span title={change.uncertainty_reason || ''} className="inline-flex items-center gap-1 whitespace-nowrap h-[22px] px-2 rounded-[2px] border border-dashed border-ochre text-ochre text-[11px] font-semibold uppercase tracking-[0.1em] bg-ivory cursor-help">
      ◆ {label}
    </span>
  )
}

export function DeptChips({ depts = [] }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {depts.map((d) => <span key={d} className="px-1.5 py-px text-[12px] border border-rule rounded-[2px] text-ink-muted bg-paper">{d}</span>)}
    </span>
  )
}

export function OldNew({ change }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className="text-ink-faint line-through decoration-ink-faint/60">{change.old_value}</span>
      <span className="text-gold">→</span>
      <span className="text-forest font-semibold">{change.new_value}</span>
    </span>
  )
}

// ── states ──────────────────────────────────────────────────
export function Loading({ label = 'Loading…' }) {
  return <div className="flex items-center gap-3 py-12 justify-center text-ink-muted"><Spinner /><span className="font-serif italic text-[18px]">{label}</span></div>
}

export function EmptyState({ title, children }) {
  return (
    <div className="text-center py-14 px-6">
      <div className="mx-auto mb-4 w-10 h-10 border border-gold rotate-45" />
      <p className="font-serif text-[22px] text-ink">{title}</p>
      {children && <p className="mt-1 text-[14px] text-ink-muted max-w-md mx-auto">{children}</p>}
    </div>
  )
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null
  return (
    <div role="alert" className="flex items-start justify-between gap-4 px-4 py-3 border-l-[3px] border-burgundy bg-burgundy-50 text-burgundy text-[14px] rounded-[2px]">
      <div><span className="font-semibold">{error.status === 404 ? 'Not available. ' : error.status === 403 ? 'Not permitted. ' : ''}</span>{error.message}</div>
      {onRetry && <button className="font-semibold underline underline-offset-4 shrink-0" onClick={onRetry}>Try again</button>}
    </div>
  )
}

// ── table ───────────────────────────────────────────────────
export function Table({ columns, rows, onRowClick, empty }) {
  if (!rows?.length) return empty || <EmptyState title="Nothing here yet." />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-cream">
            {columns.map((c) => <th key={c.key} className={`label-caps px-4 py-2.5 font-semibold border-b border-rule ${c.className || ''}`}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={`border-b border-hairline last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-rowhover' : ''}`}>
              {columns.map((c) => <td key={c.key} className={`px-4 py-3.5 align-middle text-[14px] ${c.className || ''}`}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── modal ───────────────────────────────────────────────────
export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(31,30,27,.45)]" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" className="panel w-full max-w-[520px]" onMouseDown={(e) => e.stopPropagation()}>
        <div className="px-6 pt-5 pb-4 border-b border-hairline">
          <h3 className="text-[24px]">{title}</h3>
          <div className="gold-rule mt-2" />
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-hairline bg-ivory flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  )
}

// ── toast ───────────────────────────────────────────────────
let pushToast = () => {}
export const toast = (message, kind = 'success') => pushToast({ message, kind, id: Math.random() })
export function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => {
    pushToast = (t) => {
      setItems((xs) => [...xs, t])
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), 4000)
    }
  }, [])
  return (
    <div className="fixed bottom-5 right-5 z-[60] space-y-2">
      {items.map((t) => (
        <div key={t.id} className={`panel px-4 py-3 text-[14px] border-l-[3px] min-w-[280px] ${t.kind === 'error' ? 'border-l-burgundy text-burgundy' : 'border-l-forest text-ink'}`}>{t.message}</div>
      ))}
    </div>
  )
}

export function Crest({ org, size = 36, light }) {
  const accent = org?.branding?.accent_hex || '#1F3A2E'
  return (
    <span className={`inline-flex items-center justify-center border border-gold font-serif font-semibold shrink-0 ${light ? 'bg-ivory' : 'bg-paper'}`}
          style={{ width: size, height: size, color: accent, fontSize: size * 0.55, borderRadius: 2 }}>
      {org?.branding?.monogram || org?.name?.[0] || '·'}
    </span>
  )
}
