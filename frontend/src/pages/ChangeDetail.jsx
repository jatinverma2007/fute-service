import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import DecisionModal from '../DecisionModal'
import { Button, chgId, DeptChips, EmptyState, ErrorBanner, fmtDate, Loading, PageHeader, Panel, StatusBadge, UncertainBadge, useApi } from '../ui'

function Highlight({ text, value }) {
  const i = value ? text.toLowerCase().indexOf(value.toLowerCase()) : -1
  if (i < 0) return text
  return <>{text.slice(0, i)}<mark className="bg-transparent text-ink font-semibold underline decoration-gold decoration-2 underline-offset-4">{text.slice(i, i + value.length)}</mark>{text.slice(i + value.length)}</>
}

export default function ChangeDetail() {
  const { id } = useParams()
  const { can } = useAuth()
  const { data: c, loading, error, reload } = useApi(() => api.change(id), [id])
  const [deciding, setDeciding] = useState(null)

  if (loading) return <Loading />
  if (error?.status === 404) return <Panel><EmptyState title="This change isn't available to you.">It may belong to another organisation, or it may not be approved yet.</EmptyState></Panel>
  if (error) return <ErrorBanner error={error} onRetry={reload} />

  return (
    <>
      <div className="text-[13px] text-ink-muted mb-3">
        <Link to={`/projects/${c.project_id}?tab=changes`} className="hover:text-forest">{c.project_name}</Link> <span className="text-gold mx-1" aria-hidden="true">/</span> <span className="font-mono">{chgId(c.id)}</span>
      </div>
      <PageHeader eyebrow={`${c.project_name} · ${chgId(c.id)}`} title={c.field_name}
        meta={<span className="flex flex-wrap gap-2 items-center"><StatusBadge status={c.status} /><UncertainBadge change={c} /><span className="text-[13px]">Detected {fmtDate(c.created_at)}</span></span>}>
        {can('decide') && c.status === 'pending' && <>
          <Button variant="danger" onClick={() => setDeciding('rejected')}>Reject</Button>
          <Button onClick={() => setDeciding('approved')}>Approve</Button>
        </>}
      </PageHeader>

      {c.is_uncertain && (
        <div className="mb-6 px-4 py-3 border border-dashed border-ochre bg-ivory text-[14px] text-ochre">
          <b>Review with care.</b> {c.uncertainty_reason}
        </div>
      )}

      <Panel title="Evidence" subtitle="Quoted by the AI and checked against the stored documents." className="mb-8">
        <div className="grid md:grid-cols-2 gap-6">
          {[['Earlier version', c.evidence_old, c.old_value], ['Revised version', c.evidence_new, c.new_value]].map(([label, text, value]) => (
            <div key={label}>
              <div className="label-caps mb-2">{label}</div>
              <blockquote className="px-5 py-4 bg-cream border-l-2 border-gold font-serif text-[19px] leading-relaxed">“<Highlight text={text} value={value} />”</blockquote>
              <div className={`mt-2 text-[12px] ${c.evidence_verified ? 'text-forest' : 'text-ochre'}`}>{c.evidence_verified ? '✓ Verified in document' : '◆ Not found verbatim in document'}</div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid lg:grid-cols-2 gap-8">
        <Panel title="Impact">
          <dl className="grid grid-cols-2 gap-x-10 gap-y-5">
            <div className="col-span-2"><dt className="label-caps mb-1.5">Affected departments</dt><dd><DeptChips depts={c.affected_departments} /></dd></div>
            <div className="col-span-2"><dt className="label-caps mb-1.5">Suggested action</dt><dd className="font-serif italic text-[19px] leading-snug">{c.suggested_action}</dd></div>
            <div><dt className="label-caps mb-1">Impact</dt><dd className="capitalize">{c.impact_type}</dd></div>
            <div><dt className="label-caps mb-1">AI confidence</dt><dd className="capitalize">{c.confidence}</dd></div>
          </dl>
        </Panel>
        <Panel title="Decision history" bodyClass="px-6 py-2">
          {c.decisions.length === 0 ? <p className="py-5 font-serif italic text-[17px] text-ink-muted">Awaiting a reviewer's decision.</p> : (
            <ol>{c.decisions.map((d) => (
              <li key={d.id} className="py-4 border-b border-hairline last:border-0">
                <div className="flex items-center justify-between gap-3"><StatusBadge status={d.decision} /><span className="text-[12px] text-ink-faint">{fmtDate(d.created_at)}</span></div>
                <div className="mt-2 text-[14px]"><span className="font-semibold">{d.reviewer}</span>{d.comment && <span className="text-ink-muted">: “{d.comment}”</span>}</div>
              </li>
            ))}</ol>
          )}
        </Panel>
      </div>

      {deciding && <DecisionModal change={c} decision={deciding} onClose={() => setDeciding(null)} onDone={() => { setDeciding(null); reload() }} />}
    </>
  )
}
