import { useState } from 'react'
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import DecisionModal from '../DecisionModal'
import {
  Button, chgId, DeptChips, EmptyState, ErrorBanner, fmtDate, Loading, OldNew, PageHeader, Panel, StatusBadge, Table,
  UncertainBadge, useApi,
} from '../ui'

const FILTERS = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']]

export default function ReviewQueue() {
  const { can } = useAuth()
  const nav = useNavigate()
  const { refreshCounts } = useOutletContext() || {}
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'pending'
  const uncertainOnly = params.get('uncertain') === '1'
  const { data, loading, error, reload } = useApi(() => api.changes({ status, uncertain_only: uncertainOnly || '' }), [status, uncertainOnly])
  const [deciding, setDeciding] = useState(null)

  const set = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p) }

  return (
    <>
      <PageHeader eyebrow="Change control" title="Review Queue" meta="AI-detected changes awaiting an authorised decision." />
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {FILTERS.map(([k, label]) => (
          <button key={k} onClick={() => set('status', k === 'pending' ? '' : k)}
            className={`h-8 px-3.5 text-[13px] font-semibold rounded-[2px] border transition-colors ${status === k ? 'bg-forest text-ivory border-forest' : 'bg-paper text-ink-muted border-rule hover:text-ink'}`}>{label}</button>
        ))}
        <span className="w-px h-6 bg-rule mx-2" />
        <label className="inline-flex items-center gap-2 text-[13px] text-ink-muted cursor-pointer">
          <input type="checkbox" className="accent-forest" checked={uncertainOnly} onChange={(e) => set('uncertain', e.target.checked ? '1' : '')} />
          Uncertain only
        </label>
      </div>
      <ErrorBanner error={error} onRetry={reload} />
      {loading ? <Loading /> : (
        <Panel bodyClass="p-0">
          <Table rows={data || []} onRowClick={(c) => nav(`/changes/${c.id}`)}
            empty={<EmptyState title={status === 'pending' ? 'Nothing awaits review.' : 'No changes match this filter.'} />}
            columns={[
              { key: 'f', label: 'Change', render: (c) => (
                <div>
                  <div className="font-semibold">{c.field_name}</div>
                  <div className="text-[12px] text-ink-muted"><span className="font-mono">{chgId(c.id)}</span> · {c.project_name} · {fmtDate(c.created_at)}</div>
                </div>) },
              { key: 'on', label: 'Old → New', render: (c) => <OldNew change={c} /> },
              { key: 'd', label: 'Departments', render: (c) => <DeptChips depts={c.affected_departments} /> },
              { key: 's', label: 'Status', render: (c) => <div className="flex flex-col gap-1 items-start"><StatusBadge status={c.status} /><UncertainBadge change={c} /></div> },
              can('decide') && { key: 'a', label: '', className: 'text-right', render: (c) => c.status === 'pending' && (
                <div className="flex gap-2 justify-end" onClick={(e) => e.stopPropagation()}>
                  <Button variant="danger" className="h-8 px-3 text-[13px]" onClick={() => setDeciding([c, 'rejected'])}>Reject</Button>
                  <Button className="h-8 px-3 text-[13px]" onClick={() => setDeciding([c, 'approved'])}>Approve</Button>
                </div>
              ) },
            ].filter(Boolean)} />
        </Panel>
      )}
      {deciding && <DecisionModal change={deciding[0]} decision={deciding[1]} onClose={() => setDeciding(null)}
        onDone={() => { setDeciding(null); reload(); refreshCounts?.() }} />}
    </>
  )
}
