import { Link } from 'react-router-dom'
import { EmptyState, Panel } from '../ui'

export default function NotFound() {
  return (
    <Panel>
      <EmptyState title="This page could not be found." />
      <div className="text-center"><Link to="/" className="text-forest underline underline-offset-4">Return to the overview</Link></div>
    </Panel>
  )
}
