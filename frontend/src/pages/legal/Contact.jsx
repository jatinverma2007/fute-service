import { Link } from 'react-router-dom'
import LegalPage from '../../components/LegalPage'

export default function Contact() {
  return (
    <LegalPage
      title="Contact & support"
      kicker="Help"
      summary="How to get help with this demonstration, and what to include so a problem can be traced quickly."
      reviewNotice={false}
      sections={[
        { id: 'who', title: 'Who to contact', body: <>
          <p>This copy of Project Change Desk is run by the candidate presenting it for the FUTÉ assessment. Support is given in person during the
          demonstration, or through the contact channel agreed with the assessment organiser.</p>
          <p className="text-ochre"><b>Owner to complete:</b> a support email address or form has not been supplied, so none is listed here rather than inventing one.</p>
        </> },
        { id: 'report', title: 'Reporting a problem', body: <>
          <p>Please include:</p>
          <ul>
            <li>the account you were signed in with (never your password);</li>
            <li>the page address and what you clicked;</li>
            <li>the error code shown on screen, for example <code>AI_TIMEOUT</code> or <code>DUPLICATE_VERSION</code>;</li>
            <li>any reference shown, such as <code>ref 3f9a1c2b</code>. It matches an entry in the server log.</li>
          </ul>
        </> },
        { id: 'common', title: 'Common answers', body: <>
          <h3>A comparison says "failed"</h3>
          <p>Nothing is lost. The AI service may have timed out or been busy. Press <b>Retry comparison</b> on the same page.</p>
          <h3>I can't see another team's project</h3>
          <p>That is intended: each organisation only sees its own projects, and links to other organisations' pages are refused.</p>
          <h3>I can't approve a change</h3>
          <p>Only reviewers can approve or reject. Designers upload and compare; marketing sees approved changes and alerts.</p>
        </> },
        { id: 'more', title: 'More information', body: <p>See the <Link to="/accessibility">Accessibility statement</Link> to report a barrier, or the <Link to="/privacy">Privacy Policy</Link> for data requests.</p> },
      ]}
    />
  )
}
