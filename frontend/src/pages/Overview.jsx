import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { EmptyState, ErrorBanner, fmtDate, Loading, PageHeader, Panel, useApi } from '../ui'

const ROLE_NOTE = {
  designer: ['Upload a revision', '/projects', 'Upload a revised brief to a project and run an AI comparison.'],
  reviewer: ['Open the review queue', '/reviews', 'Review AI-detected changes. Nothing becomes current without your decision.'],
  marketing: ['See approved changes', '/approved', 'You see approved changes and alerts for your department.'],
}

export default function Overview() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useApi(() => api.dashboard(), [])
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const [cta, to, note] = ROLE_NOTE[user.role]

  return (
    <>
      <PageHeader docTitle="Overview" eyebrow={user.org.name} title={`${greet}, ${user.full_name}.`}
        meta={user.org.branding?.tagline} />
      <ErrorBanner error={error} onRetry={reload} />
      {loading ? <Loading /> : data && (
        <>
          <div className="panel grid grid-cols-2 md:grid-cols-4 mb-8">
            {[
              ['Projects', data.stats.projects, '/projects'],
              ['Pending review', user.role === 'marketing' ? '—' : data.stats.pending, '/reviews'],
              ['Approved changes', data.stats.approved, '/approved'],
              ['Unread alerts', data.stats.unread, '/notifications'],
            ].map(([label, value, href], i) => (
              <Link key={label} to={href} className={`px-6 py-6 hover:bg-rowhover border-hairline ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''}`}>
                <div className="label-caps">{label}</div>
                <div className="font-serif text-[44px] leading-none mt-3 tnum text-forest">{value}</div>
              </Link>
            ))}
          </div>

          <div className="grid lg:grid-cols-[2fr_1fr] gap-8">
            <Panel title="Recent activity" bodyClass="p-0">
              {data.activity.length === 0 ? <EmptyState title="No activity yet.">Begin by uploading a project brief.</EmptyState> : (
                <ul>
                  {data.activity.map((a, i) => (
                    <li key={i} className="flex gap-4 px-6 py-3.5 border-b border-hairline last:border-0">
                      <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${a.kind === 'upload' ? 'bg-gold' : 'bg-forest'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px]">{a.text}</div>
                        {a.comment && <div className="text-[13px] text-ink-muted italic truncate">{a.comment}</div>}
                      </div>
                      <div className="text-[12px] text-ink-faint whitespace-nowrap">{fmtDate(a.at)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="Your desk">
              <p className="text-[14px] text-ink-muted mb-5">{note}</p>
              <Link to={to} className="inline-flex h-10 px-[18px] items-center whitespace-nowrap bg-forest text-ivory text-[14px] font-semibold rounded-[2px] hover:bg-forest-700">{cta}</Link>
            </Panel>
          </div>
        </>
      )}
    </>
  )
}
