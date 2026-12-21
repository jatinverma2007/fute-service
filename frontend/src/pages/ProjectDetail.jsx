import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import {
  Button, ChangeCard, chgId, EmptyState, ErrorBanner, fmtDate, fmtSize, inputCls, Loading, OldNew, PageHeader, Panel,
  StatusBadge, Table, toast, UncertainBadge, useApi,
} from '../ui'

export default function ProjectDetail() {
  const { id } = useParams()
  const { user, can } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'versions'
  const project = useApi(() => api.project(id), [id])
  const versions = useApi(() => api.versions(id), [id])

  if (project.error?.status === 404) {
    return (
      <Panel>
        <EmptyState title="This project isn't available in your organisation.">
          It may belong to another organisation, or it may not exist. Access is checked on the server for every request.
        </EmptyState>
        <div className="text-center"><Link to="/projects" className="text-forest underline underline-offset-4">Back to projects</Link></div>
      </Panel>
    )
  }
  if (project.loading) return <Loading />
  if (project.error) return <ErrorBanner error={project.error} onRetry={project.reload} />
  const p = project.data

  const tabs = [['versions', 'Versions'], can('compare') && ['comparisons', 'Comparisons'], ['changes', 'Changes']].filter(Boolean)

  return (
    <>
      <div className="text-[13px] text-ink-muted mb-3"><Link to="/projects" className="hover:text-forest">Projects</Link> <span className="text-gold mx-1" aria-hidden="true">/</span> {p.name}</div>
      <PageHeader eyebrow={`Project ${p.code} · fictional`} title={p.name} meta={p.description} />

      <div className="grid lg:grid-cols-[1fr_340px] gap-8 items-start">
        <div className="min-w-0">
          <div className="flex gap-6 border-b border-rule mb-6">
            {tabs.map(([k, label]) => (
              <button key={k} onClick={() => setParams({ tab: k })}
                className={`pb-3 -mb-px text-[14px] font-semibold border-b-2 transition-colors ${tab === k ? 'border-gold text-forest' : 'border-transparent text-ink-muted hover:text-ink'}`}>{label}</button>
            ))}
          </div>
          {tab === 'versions' && <VersionsTab projectId={id} versions={versions} canUpload={can('upload')} canCompare={can('compare')} onChange={() => { versions.reload(); project.reload() }} />}
          {tab === 'comparisons' && can('compare') && <ComparisonsTab projectId={id} />}
          {tab === 'changes' && <ChangesTab projectId={id} role={user.role} />}
        </div>

        <Panel title="Current approved values" subtitle="Only reviewer-approved changes appear here." bodyClass="p-0">
          {p.current_values.length === 0 ? (
            <p className="px-6 py-6 text-[14px] text-ink-muted italic font-serif text-[17px]">No approved changes yet.</p>
          ) : (
            <dl>
              {p.current_values.map((v) => (
                <div key={v.change_id} className="relative px-6 py-3.5 border-b border-hairline last:border-0 hover:bg-rowhover">
                  <dt className="label-caps">{v.field}</dt>
                  <dd className="font-serif text-[20px] text-forest mt-0.5">
                    {/* the link covers the whole row; the list structure stays valid */}
                    <Link to={`/changes/${v.change_id}`} className="after:absolute after:inset-0">{v.value}</Link>
                  </dd>
                  <dd className="text-[12px] text-ink-faint">Approved {fmtDate(v.approved_at)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>
      </div>
    </>
  )
}

function VersionsTab({ projectId, versions, canUpload, canCompare, onChange }) {
  const nav = useNavigate()
  const [preview, setPreview] = useState({})
  const list = versions.data || []
  const [base, setBase] = useState('')
  const [target, setTarget] = useState('')
  const [comparing, setComparing] = useState(false)

  useEffect(() => {
    if (list.length >= 2) { setTarget(String(list[0].id)); setBase(String(list[1].id)) }
  }, [versions.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const togglePreview = async (v) => {
    if (preview[v.id]) return setPreview((p) => ({ ...p, [v.id]: null }))
    try { const full = await api.version(v.id); setPreview((p) => ({ ...p, [v.id]: full.content_text })) } catch (e) { toast(e.message, 'error') }
  }

  const runCompare = async () => {
    setComparing(true)
    try {
      const c = await api.compare(projectId, Number(base), Number(target))
      if (c.status === 'failed') toast(`AI comparison failed: ${c.error_message} You can retry.`, 'error')
      else toast(`Comparison complete: ${c.changes.length} change(s) awaiting review.`)
      nav(`/comparisons/${c.id}`)
    } catch (e) { toast(e.message, 'error') } finally { setComparing(false) }
  }

  return (
    <div className="space-y-8">
      {canUpload && <UploadBox projectId={projectId} nextVersion={(list[0]?.version_number || 0) + 1} onUploaded={onChange} />}

      {canCompare && list.length >= 2 && (
        <Panel title="Compare versions" subtitle="The AI (Groq) extracts each changed field with evidence quoted from both versions. Every result needs reviewer approval.">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block"><span className="label-caps block mb-1.5">From</span>
              <select className={`${inputCls} w-72`} value={base} onChange={(e) => setBase(e.target.value)}>
                {list.map((v) => <option key={v.id} value={v.id}>v{v.version_number} · {v.original_filename}</option>)}
              </select></label>
            <span className="pb-2.5 text-gold" aria-hidden="true">→</span>
            <label className="block"><span className="label-caps block mb-1.5">To</span>
              <select className={`${inputCls} w-72`} value={target} onChange={(e) => setTarget(e.target.value)}>
                {list.map((v) => <option key={v.id} value={v.id}>v{v.version_number} · {v.original_filename}</option>)}
              </select></label>
            <Button onClick={runCompare} loading={comparing} disabled={!base || !target || base === target}>
              {comparing ? 'Reading both versions…' : 'Run AI comparison'}
            </Button>
          </div>
          <p className="mt-3 text-[13px] text-ink-muted">
            <span className="label-caps mr-1">From</span> the earlier brief, <span className="label-caps mx-1">To</span> the revised brief.
            Upload the original first so version numbers follow the real order.
          </p>
        </Panel>
      )}

      <Panel title="Version history" subtitle="Every upload is kept. Earlier versions are never overwritten." bodyClass="px-6 py-2">
        {versions.loading ? <Loading /> : versions.error ? <ErrorBanner error={versions.error} onRetry={versions.reload} /> :
          list.length === 0 ? <EmptyState title="No versions yet.">{canUpload ? 'Upload the first project brief above.' : 'A designer has not uploaded a brief yet.'}</EmptyState> : (
            <ol className="relative">
              {list.map((v, i) => (
                <li key={v.id} className="relative pl-8 py-4 border-b border-hairline last:border-0">
                  <span className={`absolute left-0 top-[22px] w-3 h-3 rotate-45 border border-gold ${i === 0 ? 'bg-gold' : 'bg-paper'}`} />
                  {i < list.length - 1 && <span className="absolute left-[5.5px] top-[36px] bottom-[-18px] w-px bg-rule" />}
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-[15px] font-medium text-forest">v{v.version_number}</span>
                      <span className="text-[14px] truncate" title={v.original_filename}>{v.original_filename}</span>
                      {i === 0 && <span className="label-caps text-gold-ink">Latest</span>}
                    </div>
                    <button onClick={() => togglePreview(v)} className="text-[13px] text-forest hover:underline underline-offset-4 shrink-0 whitespace-nowrap">{preview[v.id] ? 'Hide text' : 'View text'}</button>
                  </div>
                  <div className="text-[13px] text-ink-muted mt-0.5">Uploaded by {v.uploaded_by} · {fmtDate(v.uploaded_at)} · {fmtSize(v.size_bytes)}</div>
                  {preview[v.id] && <pre className="mt-3 p-4 bg-cream border border-hairline font-mono text-[12.5px] whitespace-pre-wrap leading-relaxed">{preview[v.id]}</pre>}
                </li>
              ))}
            </ol>
          )}
      </Panel>
    </div>
  )
}

function UploadBox({ projectId, nextVersion, onUploaded }) {
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)

  const pick = (f) => {
    setError('')
    if (!f) return
    if (!/\.(txt|pdf)$/i.test(f.name)) { setFile(null); return setError('Only .txt files and text-based .pdf files are accepted.') }
    if (f.size > 2 * 1024 * 1024) { setFile(null); return setError('The file exceeds the 2 MB limit.') }
    setFile(f)
  }
  const upload = async () => {
    setBusy(true); setError('')
    try {
      const v = await api.upload(projectId, file)
      toast(`Version ${v.version_number} recorded.`)
      setFile(null); if (input.current) input.current.value = ''
      onUploaded()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <Panel title="Upload a revision" subtitle="Plain text or text-based PDF, up to 2 MB.">
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]) }}
        className={`border border-dashed rounded-[2px] px-6 py-8 text-center transition-colors ${drag ? 'border-forest bg-forest-50' : 'border-rule bg-ivory'}`}>
        <p className="font-serif text-[20px]">Drop a project brief here</p>
        <p className="text-[13px] text-ink-muted mt-1">or <button type="button" className="text-forest underline underline-offset-4" onClick={() => input.current?.click()}>browse your files</button></p>
        <input ref={input} type="file" accept=".txt,.pdf,text/plain,application/pdf" className="hidden" onChange={(e) => pick(e.target.files[0])} />
      </div>
      {file && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-cream border border-hairline">
          <div className="text-[14px]"><span className="font-semibold">{file.name}</span> <span className="text-ink-muted">· {fmtSize(file.size)}</span></div>
          <Button onClick={upload} loading={busy}>Upload as v{nextVersion}</Button>
        </div>
      )}
      {error && <div role="alert" className="mt-4 text-[14px] text-burgundy border-l-[3px] border-burgundy bg-burgundy-50 px-3 py-2">{error}</div>}
    </Panel>
  )
}

function ComparisonsTab({ projectId }) {
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi(() => api.comparisons(projectId), [projectId])
  if (loading) return <Loading />
  return (
    <>
      <ErrorBanner error={error} onRetry={reload} />
      <Panel bodyClass="p-0">
        <Table rows={data || []} onRowClick={(c) => nav(`/comparisons/${c.id}`)}
          empty={<EmptyState title="No comparisons yet.">Upload two versions, then run an AI comparison.</EmptyState>}
          columns={[
            { key: 'v', label: 'Versions', render: (c) => <span className="font-mono">v{c.base_version} → v{c.target_version}</span> },
            { key: 's', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            { key: 'n', label: 'Changes', render: (c) => <span className="tnum">{c.change_count}</span> },
            { key: 'a', label: 'Attempts', render: (c) => <span className="tnum text-ink-muted">{c.attempt_count}</span> },
            { key: 'd', label: 'Run', render: (c) => <span className="text-ink-muted">{fmtDate(c.created_at)}</span> },
          ]} />
      </Panel>
    </>
  )
}

function ChangesTab({ projectId, role }) {
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi(() => api.changes({ status: role === 'marketing' ? 'approved' : 'all', project_id: projectId }), [projectId])
  if (loading) return <Loading />
  return (
    <>
      <ErrorBanner error={error} onRetry={reload} />
      <Panel bodyClass="p-0">
        <Table rows={data || []} onRowClick={(c) => nav(`/changes/${c.id}`)}
          renderCard={(c) => <ChangeCard change={c} to={`/changes/${c.id}`} />}
          empty={<EmptyState title="No changes recorded." />}
          columns={[
            { key: 'f', label: 'Change', render: (c) => <div><div className="font-semibold">{c.field_name}</div><div className="font-mono text-[12px] text-ink-muted whitespace-nowrap">{chgId(c.id)}</div></div> },
            { key: 'on', label: 'Old → New', render: (c) => <OldNew change={c} /> },
            { key: 's', label: 'Status', render: (c) => <div className="flex flex-col gap-1 items-start"><StatusBadge status={c.status} /><UncertainBadge change={c} /></div> },
          ]} />
      </Panel>
    </>
  )
}
