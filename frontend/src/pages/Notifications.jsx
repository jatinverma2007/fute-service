import { useNavigate, useOutletContext } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Button, EmptyState, ErrorBanner, fmtDate, Loading, PageHeader, Panel, toast, useApi } from '../ui'

export default function Notifications() {
  const { user } = useAuth()
  const nav = useNavigate()
  const { refreshCounts } = useOutletContext() || {}
  const { data, loading, error, reload } = useApi(() => api.notifications(), [])

  const open = async (n) => {
    if (!n.is_read) await api.readNotification(n.id).catch(() => {})
    refreshCounts?.()
    nav(`/changes/${n.change_id}`)
  }
  const readAll = async () => {
    try { const r = await api.readAll(); toast(`${r.updated} alert(s) marked as read.`); reload(); refreshCounts?.() } catch (e) { toast(e.message, 'error') }
  }

  return (
    <>
      <PageHeader eyebrow={`${user.department} department`} title="Notifications" meta="Alerts are sent to your department when a change affecting it is approved.">
        {data?.unread > 0 && <Button variant="secondary" onClick={readAll}>Mark all as read</Button>}
      </PageHeader>
      <ErrorBanner error={error} onRetry={reload} />
      {loading ? <Loading /> : (
        <Panel bodyClass="p-0">
          {!data?.items.length ? <EmptyState title="You're all caught up.">No alerts for your department yet.</EmptyState> : (
            <ul>
              {data.items.map((n) => (
                <li key={n.id}>
                  <button onClick={() => open(n)} className={`w-full text-left flex gap-4 px-6 py-4 border-b border-hairline last:border-0 border-l-[3px] hover:bg-rowhover ${n.is_read ? 'border-l-transparent' : 'border-l-gold bg-gold-50/40'}`}>
                    <div className="flex-1 min-w-0">
                      <div className={`text-[15px] ${n.is_read ? 'text-ink-muted' : 'font-semibold text-ink'}`}>{n.title}</div>
                      <div className="text-[13px] text-ink-muted mt-0.5">{n.body}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[12px] text-ink-faint">{fmtDate(n.created_at)}</div>
                      <div className="label-caps mt-1 text-[10px]">{n.is_read ? 'Read' : <span className="text-gold-ink">Unread</span>}</div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  )
}
