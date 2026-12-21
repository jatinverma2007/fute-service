import { usePageTitle } from '../ui'
import PublicLayout from './PublicLayout'

/**
 * Long-form document template: title, dates, review notice, sticky contents list, readable measure.
 * `sections` = [{ id, title, body: <JSX> }]
 */
export default function LegalPage({ title, kicker = 'Policy', summary, updated = '21 December 2026', sections, reviewNotice = true, children }) {
  usePageTitle(title)
  return (
    <PublicLayout>
      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)] gap-x-16 gap-y-8">
        <div className="lg:col-start-2">
          <div className="label-caps text-gold-ink mb-2">{kicker}</div>
          <h1 className="t-title">{title}</h1>
          {summary && <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-ink-muted">{summary}</p>}
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-1 text-[13px]">
            <div className="flex gap-2"><dt className="text-ink-faint">Last updated</dt><dd className="tnum">{updated}</dd></div>
            <div className="flex gap-2"><dt className="text-ink-faint">Status</dt><dd>Draft for a demonstration build</dd></div>
          </dl>
          {reviewNotice && (
            <p role="note" className="mt-6 max-w-[68ch] px-4 py-3 border-l-[3px] border-ochre bg-paper text-[14px] text-ochre">
              <b>Requires owner and legal review.</b> Written to describe how this demonstration actually behaves. It has not been reviewed by a lawyer, and the
              operating entity, address and governing law have not been supplied.
            </p>
          )}
        </div>

        {sections?.length > 2 && (
          <nav aria-label="On this page" className="lg:row-start-1 lg:row-span-2 lg:col-start-1">
            <div className="lg:sticky lg:top-8">
              <div className="label-caps mb-3">On this page</div>
              <ol className="space-y-2 text-[14px] border-l border-rule">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="block pl-4 -ml-px border-l border-transparent hover:border-gold text-ink-muted hover:text-forest">
                      <span className="tnum text-ink-faint mr-2">{String(i + 1).padStart(2, '0')}</span>{s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}

        <article className="prose-legal lg:col-start-2">
          {sections?.map((s, i) => (
            <section key={s.id} aria-labelledby={s.id}>
              <h2 id={s.id}><span className="tnum text-gold-ink text-[0.7em] mr-3 align-middle font-sans font-semibold">{String(i + 1).padStart(2, '0')}</span>{s.title}</h2>
              {s.body}
            </section>
          ))}
          {children}
        </article>
      </div>
    </PublicLayout>
  )
}
