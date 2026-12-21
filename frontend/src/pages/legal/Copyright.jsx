import LegalPage from '../../components/LegalPage'

const FRONTEND = [
  ['React, React DOM', 'MIT'], ['React Router', 'MIT'], ['Three.js', 'MIT'], ['GSAP', "GreenSock Standard 'no charge' licence"],
  ['Tailwind CSS', 'MIT'], ['Vite', 'MIT'],
]
const BACKEND = [
  ['FastAPI', 'MIT'], ['Uvicorn', 'BSD-3-Clause'], ['SQLAlchemy', 'MIT'], ['Pydantic, pydantic-settings', 'MIT'], ['PyJWT', 'MIT'],
  ['bcrypt', 'Apache-2.0'], ['python-multipart', 'Apache-2.0'], ['pypdf', 'BSD-3-Clause'], ['OpenAI Python SDK (used for Groq and OpenAI)', 'Apache-2.0'],
]
const FONTS = [['Cormorant Garamond', 'SIL Open Font License 1.1'], ['Source Sans 3', 'SIL Open Font License 1.1'], ['IBM Plex Mono', 'SIL Open Font License 1.1']]

const List = ({ rows }) => (
  <dl className="grid sm:grid-cols-[1fr_auto] border-t border-rule">
    {rows.map(([n, l]) => <div key={n} className="contents"><dt className="py-2 border-b border-hairline">{n}</dt><dd className="py-2 border-b border-hairline text-ink-muted sm:text-right">{l}</dd></div>)}
  </dl>
)

export default function Copyright() {
  return (
    <LegalPage
      title="Copyright & licences"
      kicker="Ownership"
      summary="Who owns what in this application, and the open-source software it is built on."
      reviewNotice={false}
      sections={[
        { id: 'app', title: 'The application', body: <>
          <p>The Project Change Desk source code and interface were written for the FUTÉ developer assessment by the candidate, with the help of an
          AI coding assistant (Claude Code), as disclosed in the project README. Copyright belongs to its author unless the assessment terms say otherwise.</p>
          <p>The sample project briefs (Cedar Heights, Maple Court) are fictional data supplied in the assessment brief.</p>
        </> },
        { id: 'frontend', title: 'Interface libraries', body: <List rows={FRONTEND} /> },
        { id: 'backend', title: 'Server libraries', body: <List rows={BACKEND} /> },
        { id: 'fonts', title: 'Typefaces', body: <><List rows={FONTS} /><p className="mt-4">The typefaces are bundled with the application and served from the same address, under their open licences.</p></> },
        { id: 'source', title: 'Where these were checked', body: <p>Licences were read from each installed package's own metadata in this build. The full licence texts ship
          inside each package's folder.</p> },
      ]}
    />
  )
}
