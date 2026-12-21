import { Link } from 'react-router-dom'
import LegalPage from '../../components/LegalPage'

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary="What Project Change Desk stores, why, where it goes, and how long it stays. This describes the demonstration build exactly as it runs today."
      sections={[
        { id: 'scope', title: 'Who this applies to', body: <>
          <p>Project Change Desk is a demonstration application built for the FUTÉ developer assessment. It is meant to be used with the
          synthetic project briefs supplied in that assessment, by the four seeded demonstration accounts and any organisation added by its operator.</p>
          <p><b>Do not upload real client documents or personal information.</b> The application has not been prepared for production data.</p>
          <p>The operator (the person or organisation running this copy) is responsible for the data it holds. Their name and contact details
          have not been supplied yet and must be added here before any real use.</p>
        </> },
        { id: 'collect', title: 'Information the application stores', body: <>
          <h3>Accounts</h3>
          <ul>
            <li>Name, email address, role (designer, reviewer or marketing), department and organisation.</li>
            <li>A one-way bcrypt hash of the password. The password itself is never stored.</li>
          </ul>
          <h3>Documents and their history</h3>
          <ul>
            <li>Each uploaded file: the original bytes, the extracted text, file name, size, a SHA-256 fingerprint, who uploaded it and when.</li>
            <li>AI comparison records: the model used, the AI's raw response, token counts, response time, attempt count and any error code.</li>
            <li>Detected changes, reviewer decisions with their comments, and in-app alerts with read/unread status.</li>
          </ul>
          <p>Versions and decisions are never overwritten. This is deliberate: change control needs a complete history.</p>
        </> },
        { id: 'use', title: 'Why it is used', body: <ul>
          <li>To sign you in and keep each organisation's data separate from every other organisation's.</li>
          <li>To compare document versions, record review decisions and alert the departments affected by an approved change.</li>
          <li>To diagnose failures (for example, an AI timeout) and to estimate AI usage costs.</li>
        </ul> },
        { id: 'ai', title: 'AI processing by Groq', body: <>
          <p>When a designer or reviewer runs a comparison, the full text of the two versions being compared is sent from the server to
          Groq's API, which runs the language model and returns a list of changes. Nothing is sent to Groq at any other time, and your
          browser never contacts Groq directly.</p>
          <p>Groq's own terms and data-retention policy govern what happens to that text on Groq's side. The operator must review those
          terms before uploading anything other than synthetic data. The operator can switch the provider to OpenAI in server configuration;
          the same rules then apply to OpenAI.</p>
          <p>AI output is treated as a proposal only. Every detected change must be approved by an authorised reviewer before it becomes current.</p>
        </> },
        { id: 'browser', title: 'What is kept in your browser', body: <>
          <ul>
            <li><code>pcd_token</code> in <b>session storage</b>: your sign-in token. It is removed when you sign out or close the tab, and it expires after eight hours.</li>
            <li><code>pcd_prefs</code> in <b>local storage</b>: only created if you change your display preferences. It holds your motion and 3D-model choices.</li>
          </ul>
          <p>The application sets no cookies and loads no analytics, advertising or tracking scripts. Fonts are served from the application itself,
          so your browser makes no requests to third parties. See the <Link to="/cookies">Cookie Policy</Link>.</p>
        </> },
        { id: 'where', title: 'Where data is stored', body: <>
          <p>All data lives in a single database on the server running this copy. In the local demonstration that is a SQLite file on the
          operator's computer. If the application is deployed to a cloud host, the database lives with that host.</p>
          <p>Access is limited by organisation and role, and this is enforced on the server for every request.</p>
        </> },
        { id: 'retention', title: 'How long it is kept', body: <>
          <p>Data is kept until the operator deletes it. The operator can erase everything except the seeded accounts by resetting the
          demonstration database. There is no self-service deletion inside the application yet.</p>
        </> },
        { id: 'rights', title: 'Your choices and rights', body: <>
          <p>To ask for a copy of your data, a correction or deletion, contact the operator (see <Link to="/contact">Contact & support</Link>).
          Rights available to you depend on the law that applies to the operator, which has not been specified.</p>
        </> },
        { id: 'changes', title: 'Changes to this policy', body: <p>If the application's behaviour changes, this page must be updated at the same time and the date above revised.</p> },
      ]}
    />
  )
}
