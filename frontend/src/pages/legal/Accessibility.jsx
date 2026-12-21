import { Link } from 'react-router-dom'
import LegalPage from '../../components/LegalPage'

export default function Accessibility() {
  return (
    <LegalPage
      title="Accessibility statement"
      kicker="Inclusion"
      summary="Project Change Desk aims to meet WCAG 2.2 level AA. This page says what has been checked, how, and what is still known to fall short."
      reviewNotice={false}
      sections={[
        { id: 'measures', title: 'What is in place', body: <ul>
          <li>Text colours were measured against their backgrounds; body and interface text meets the 4.5:1 contrast ratio.</li>
          <li>Every action works with a keyboard. A "Skip to content" link appears on the first Tab press, and focus is always visible as a gold outline.</li>
          <li>Dialogs keep keyboard focus inside them, close with Escape, and return focus to the button that opened them.</li>
          <li>Status messages (saved, approved, failed) are announced to screen readers.</li>
          <li>Status is never shown by colour alone: every badge carries a word such as "Pending review" or "Rejected".</li>
          <li>Motion follows your system's reduced-motion setting, and can be overridden on the <Link to="/cookie-preferences">preferences page</Link>.</li>
          <li>The 3D building model is decorative. Screen readers skip it, and its content (the facade change) is also written out in text beside it.</li>
        </ul> },
        { id: 'tested', title: 'How it was checked', body: <p>Checked in a Chromium-based browser at widths from 320 to 1920 pixels, with keyboard-only navigation,
          and with automated Lighthouse accessibility audits. It has <b>not</b> yet been tested with a screen reader by a disabled user, or in Safari and Firefox.</p> },
        { id: 'known', title: 'Known limitations', body: <ul>
          <li>Change lists switch to a stacked layout on small screens, but the projects list and comparison history tables still scroll sideways on narrow phones.</li>
          <li>AI-generated suggested actions are written by the model and may use uneven phrasing.</li>
          <li>Uploaded PDFs must contain real text; scanned images are rejected rather than read aloud.</li>
        </ul> },
        { id: 'feedback', title: 'Report a barrier', body: <p>If something stops you using the application, tell the operator through <Link to="/contact">Contact & support</Link>, with
          the page address and the assistive technology you use.</p> },
      ]}
    />
  )
}
