import { Component } from 'react'

/** Application error page: shown if rendering throws, instead of a blank screen. */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) { return { error } }

  componentDidCatch(error, info) { console.error('Change Desk render error', error, info?.componentStack) }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main role="alert" className="min-h-screen flex items-center justify-center bg-ivory px-6">
        <div className="max-w-[520px]">
          <div className="label-caps text-burgundy mb-3">Application error</div>
          <h1 className="t-title">Something went wrong on this page.</h1>
          <p className="mt-4 text-[16px] text-ink-muted">
            Your data is safe: nothing is saved until the server confirms it. Reload the page to continue. If it happens again,
            note what you were doing and tell the person running this demonstration.
          </p>
          <div className="mt-8 flex gap-3">
            <button onClick={() => window.location.reload()} className="h-10 px-[18px] bg-forest text-ivory text-[14px] font-semibold rounded-[2px] hover:bg-forest-700">Reload page</button>
            <a href="/" className="h-10 px-[18px] inline-flex items-center border border-rule bg-paper text-[14px] font-semibold rounded-[2px] hover:bg-cream">Go to the overview</a>
          </div>
        </div>
      </main>
    )
  }
}
