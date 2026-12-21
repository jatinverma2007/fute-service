import { Link } from 'react-router-dom'
import LegalPage from '../../components/LegalPage'

const ROWS = [
  ['pcd_token', 'Session storage', 'Strictly necessary', 'Keeps you signed in for this tab. Removed on sign-out, when the tab closes, or after 8 hours.'],
  ['pcd_prefs', 'Local storage', 'Preference (only if you set one)', 'Remembers your motion and 3D-model choices from the preferences page.'],
]

export default function Cookies() {
  return (
    <LegalPage
      title="Cookie Policy"
      summary="Short version: Project Change Desk sets no cookies and runs no tracking. Two small browser-storage entries make it work."
      sections={[
        { id: 'cookies', title: 'Cookies', body: <p>The application does not set cookies, and the server never sends a <code>Set-Cookie</code> header.
          There are no analytics, advertising, social-media or other third-party scripts, so there is nothing that needs your consent before it loads.</p> },
        { id: 'storage', title: 'Browser storage we use', body: (
          <div className="not-prose overflow-x-auto my-4">
            <table className="w-full text-left text-[14px] border border-rule bg-paper">
              <thead className="bg-cream"><tr>{['Name', 'Where', 'Purpose type', 'What it does'].map((h) => <th key={h} scope="col" className="label-caps px-3 py-2 border-b border-rule">{h}</th>)}</tr></thead>
              <tbody>{ROWS.map((r) => <tr key={r[0]} className="border-b border-hairline last:border-0 align-top">
                <td className="px-3 py-3 font-mono text-[13px]">{r[0]}</td><td className="px-3 py-3">{r[1]}</td><td className="px-3 py-3">{r[2]}</td><td className="px-3 py-3">{r[3]}</td></tr>)}</tbody>
            </table>
          </div>
        ) },
        { id: 'third', title: 'Third parties', body: <p>Fonts are bundled with the application rather than loaded from a font service. AI comparisons are made
          from the server, not from your browser, so Groq never receives your browser's details. See the <Link to="/privacy">Privacy Policy</Link>.</p> },
        { id: 'control', title: 'Your controls', body: <p>You can review and change your display preferences, or erase the stored preference entry, on the
          {' '}<Link to="/cookie-preferences">preferences page</Link>. Clearing your browser's site data also removes both entries.</p> },
      ]}
    />
  )
}
