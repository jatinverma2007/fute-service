import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { EmptyState, ErrorBanner, fmtDate, Loading, PageHeader, Panel, Table, useApi } from '../ui'

export default function Projects() {
  const { user } = useAuth()
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi(() => api.projects(), [])
  return (
    <>
      <PageHeader eyebrow={user.org.name} title="Projects" meta="Every project brief, its versions and its change history." />
      <ErrorBanner error={error} onRetry={reload} />
      {loading ? <Loading /> : data && (
        <Panel bodyClass="p-0">
          <Table
            rows={data}
            onRowClick={(p) => nav(`/projects/${p.id}`)}
            empty={<EmptyState title="No projects yet." />}
            columns={[
              { key: 'code', label: 'Code', className: 'w-20', render: (p) => <span className="font-mono text-[13px] text-ink-muted">{p.code}</span> },
              { key: 'name', label: 'Project', render: (p) => <div><div className="font-serif text-[19px] font-semibold">{p.name}</div><div className="text-[13px] text-ink-muted">{p.description}</div></div> },
              { key: 'v', label: 'Latest version', render: (p) => p.latest_version ? <span className="font-mono">v{p.latest_version}</span> : <span className="text-ink-faint">None</span> },
              { key: 'pending', label: 'Pending', render: (p) => user.role === 'marketing' ? '—' : <span className={`tnum ${p.pending_count ? 'text-gold-ink font-semibold' : 'text-ink-faint'}`}>{p.pending_count}</span> },
              { key: 'u', label: 'Last updated', render: (p) => <span className="text-ink-muted">{fmtDate(p.updated_at)}</span> },
            ]}
          />
        </Panel>
      )}
    </>
  )
}
