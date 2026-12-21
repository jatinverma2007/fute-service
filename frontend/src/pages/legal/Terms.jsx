import { Link } from 'react-router-dom'
import LegalPage from '../../components/LegalPage'

export default function Terms() {
  return (
    <LegalPage
      title="Terms and Conditions"
      kicker="Terms of use"
      summary="The rules for using this demonstration of Project Change Desk."
      sections={[
        { id: 'what', title: 'What this service is', body: <>
          <p>Project Change Desk lets a design team upload revised project briefs, uses an AI model to identify what changed, and requires
          an authorised reviewer to approve each change before affected departments are alerted.</p>
          <p>This copy is a demonstration built for the FUTÉ developer assessment. It is not a commercial service and is provided without a
          service-level commitment.</p>
        </> },
        { id: 'accounts', title: 'Accounts and access', body: <ul>
          <li>Accounts are created by the operator. Keep your password private and sign out on shared computers.</li>
          <li>You may only access your own organisation's projects. Attempts to reach other organisations' data are refused and may be logged.</li>
          <li>Roles decide what you can do: designers upload and compare, reviewers approve or reject, marketing sees approved changes and alerts.</li>
        </ul> },
        { id: 'use', title: 'Acceptable use', body: <ul>
          <li>Upload only the synthetic briefs provided for the assessment, or other material you are entitled to share and that contains no personal data.</li>
          <li>Do not attempt to bypass access controls, overload the service or extract other users' data.</li>
          <li>Do not upload files containing malware or instructions intended to manipulate the AI model.</li>
        </ul> },
        { id: 'ai', title: 'AI output', body: <>
          <p>AI comparisons can be wrong or incomplete. The application checks each quoted piece of evidence against the stored documents and
          marks anything it cannot verify, but a human reviewer remains responsible for every decision. Nothing the AI produces is applied without approval.</p>
        </> },
        { id: 'warranty', title: 'No warranty', body: <p>The service is provided "as is" for demonstration and evaluation. To the extent the applicable law
          allows, no warranty is given that it will be available, error-free or fit for a particular purpose.</p> },
        { id: 'law', title: 'Governing law', body: <p>The governing law and jurisdiction have not been specified by the operator and must be added before any non-demonstration use.</p> },
        { id: 'related', title: 'Related documents', body: <p>See the <Link to="/privacy">Privacy Policy</Link>, <Link to="/cookies">Cookie Policy</Link> and <Link to="/copyright">Copyright & licences</Link>.</p> },
      ]}
    />
  )
}
