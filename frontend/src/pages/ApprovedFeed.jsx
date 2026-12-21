import { Link } from 'react-router-dom'
import { api } from '../api'
import { chgId, DeptChips, EmptyState, ErrorBanner, fmtDay, Loading, OldNew, PageHeader, Panel, useApi } from '../ui'

export default function ApprovedFeed() {
  const { data, loading, error, reload } = useApi(() => api.feed(), [])
  const groups = {}
  for (const c of data || []) (groups[fmtDay(c.decided_at)] ||= []).push(c)

  return (
    <>
      <PageHeader eyebrow="The ledger" title="Approved Changes" meta="Only changes approved by an authorised reviewer appear here." />
      <ErrorBanner error={error} onRetry={reload} />
      {loading ? <Loading /> : !data?.length ? <Panel><EmptyState title="No approved changes yet.">Approved changes will be recorded here in order.</EmptyState></Panel> : (
        <div className="space-y-10">
          {Object.entries(groups).map(([day, items]) => (
            <section key={day}>
              <h2 className="text-[24px]">{day}</h2>
              <div className="gold-rule mt-1.5 mb-4" />
              <div className="panel">
                {items.map((c) => (
                  <Link key={c.id} to={`/changes/${c.id}`} className="grid md:grid-cols-[110px_1fr_auto] gap-x-6 gap-y-1 px-6 py-4 border-b border-hairline last:border-0 hover:bg-rowhover">
                    <span className="font-mono text-[12px] text-ink-muted whitespace-nowrap pt-1">{chgId(c.id)}</span>
                    <div>
                      <div className="text-[13px] text-ink-muted"><span className="font-serif text-[17px] text-ink">{c.project_name}</span> · {c.field_name}</div>
                      <div className="text-[16px] mt-0.5"><OldNew change={c} /></div>
                      {c.last_decision && <div className="text-[13px] text-ink-muted mt-1">Approved by {c.last_decision.reviewer}{c.last_decision.comment && <> · <i>“{c.last_decision.comment}”</i></>}</div>}
                    </div>
                    <div className="md:text-right"><DeptChips depts={c.affected_departments} /></div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
