import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { motionReduced } from '../prefs'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import {
  Button, ChangeCard, chgId, DeptChips, EmptyState, ErrorBanner, fmtDate, Loading, OldNew, PageHeader, Panel, StatusBadge, Table,
  toast, UncertainBadge, useApi,
} from '../ui'

export default function Comparison() {
  const { id } = useParams()
  const nav = useNavigate()
  const { data: c, loading, error, reload } = useApi(() => api.comparison(id), [id])
  const [retrying, setRetrying] = useState(false)
  const results = useRef(null)
  const done = c?.status === 'completed'
  useLayoutEffect(() => {
    if (!done || !results.current || motionReduced()) return
    const ctx = gsap.context(() => gsap.from('tbody tr, li[data-row-id]', { opacity: 0, y: 10, duration: 0.45, ease: 'power2.out', stagger: 0.07 }), results)
    return () => ctx.revert()
  }, [done, c?.attempt_count])

  const retry = async () => {
    setRetrying(true)
    try {
      const r = await api.retry(id)
      toast(r.status === 'completed' ? `Comparison complete: ${r.changes.length} change(s).` : `Still failing: ${r.error_message}`, r.status === 'completed' ? 'success' : 'error')
      reload()
    } catch (e) { toast(e.message, 'error') } finally { setRetrying(false) }
  }

  if (loading) return <Loading />
  if (error) return <ErrorBanner error={error} onRetry={reload} />

  return (
    <>
      <div className="text-[13px] text-ink-muted mb-3"><Link to={`/projects/${c.project_id}?tab=comparisons`} className="hover:text-forest">Project</Link> <span className="text-gold mx-1" aria-hidden="true">/</span> Comparison</div>
      <PageHeader docTitle={`Comparison v${c.base_version} to v${c.target_version}`} eyebrow="AI comparison" title={<span>Version {c.base_version} <span className="text-gold" aria-hidden="true">→</span> Version {c.target_version}</span>}
        meta={<span className="flex flex-wrap gap-x-4 gap-y-1 items-center"><StatusBadge status={c.status} /><span>Model <span className="font-mono text-[13px]">{c.model || '—'}</span></span><span className="tnum">{c.input_tokens + c.output_tokens} tokens</span><span className="tnum">{(c.latency_ms / 1000).toFixed(1)} s</span><span>Attempt {c.attempt_count}</span></span>} />

      {c.status === 'failed' && (
        <div className="panel border-l-[3px] border-l-burgundy px-6 py-5 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="label-caps text-burgundy">{c.error_code}</div>
            <p className="font-serif text-[20px] mt-1">{c.error_message}</p>
            <p className="text-[13px] text-ink-muted mt-1">Nothing was lost. Existing pending changes are untouched; retry when the service is available.</p>
          </div>
          <Button onClick={retry} loading={retrying}>Retry comparison</Button>
        </div>
      )}

      {c.status === 'completed' && (
        <>
          <div className="mb-5 px-4 py-3 border-l-[3px] border-gold bg-gold-50 text-[14px] text-gold-ink">
            AI-detected changes are proposals. Each one requires an authorised reviewer's approval before it becomes current.
            Evidence quotes are checked against the documents on the server; anything that cannot be verified is marked <b>◆ Unverified</b>.
          </div>
          <Panel bodyClass="p-0"><div ref={results}>
            <Table rows={c.changes} onRowClick={(x) => nav(`/changes/${x.id}`)}
              renderCard={(x) => <ChangeCard change={x} to={`/changes/${x.id}`} meta={`${x.confidence} confidence`} />}
              empty={<EmptyState title="No differences detected.">The two versions carry the same information.</EmptyState>}
              columns={[
                { key: 'id', label: 'Ref', render: (x) => <span className="font-mono text-[12px] text-ink-muted whitespace-nowrap">{chgId(x.id)}</span> },
                { key: 'f', label: 'Field', render: (x) => <span className="font-semibold">{x.field_name}</span> },
                { key: 'on', label: 'Old → New', render: (x) => <OldNew change={x} /> },
                { key: 'd', label: 'Departments', render: (x) => <DeptChips depts={x.affected_departments} /> },
                { key: 'c', label: 'Confidence', render: (x) => <span className="capitalize text-ink-muted">{x.confidence}</span> },
                { key: 's', label: 'Status', render: (x) => <div className="flex flex-col gap-1 items-start"><StatusBadge status={x.status} /><UncertainBadge change={x} /></div> },
              ]} />
          </div></Panel>
          <p className="mt-3 text-[12px] text-ink-faint">Completed {fmtDate(c.completed_at)}</p>
        </>
      )}
    </>
  )
}
