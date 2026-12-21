import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import './prefs' // applies the saved motion preference to <html> before first paint
import { AuthProvider, useAuth } from './auth'
import ErrorBoundary from './components/ErrorBoundary'
import Shell from './Shell'
import { Loading, Toaster } from './ui'

// Route-level code splitting: each screen (and the 3D scene inside Login) loads on demand.
const Login = lazy(() => import('./pages/Login'))
const Overview = lazy(() => import('./pages/Overview'))
const Projects = lazy(() => import('./pages/Projects'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Comparison = lazy(() => import('./pages/Comparison'))
const ChangeDetail = lazy(() => import('./pages/ChangeDetail'))
const ReviewQueue = lazy(() => import('./pages/ReviewQueue'))
const ApprovedFeed = lazy(() => import('./pages/ApprovedFeed'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Settings = lazy(() => import('./pages/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))
const PublicNotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.PublicNotFound })))
const Terms = lazy(() => import('./pages/legal/Terms'))
const Privacy = lazy(() => import('./pages/legal/Privacy'))
const Cookies = lazy(() => import('./pages/legal/Cookies'))
const CookiePreferences = lazy(() => import('./pages/legal/CookiePreferences'))
const Copyright = lazy(() => import('./pages/legal/Copyright'))
const Contact = lazy(() => import('./pages/legal/Contact'))
const Accessibility = lazy(() => import('./pages/legal/Accessibility'))

function Protected({ children }) {
  const { user, ready } = useAuth()
  if (!ready) return <Loading label="Opening the desk…" />
  return user ? children : <Navigate to="/login" replace />
}

// Marketing never sees pending work: send it to the approved feed (the server enforces this too).
function PendingOnly({ children }) {
  const { can } = useAuth()
  return can('viewPending') ? children : <Navigate to="/approved" replace />
}

const APP_PATHS = ['/', '/projects', '/comparisons', '/changes', '/reviews', '/approved', '/notifications', '/settings']

/** Unknown address: signed-out visitors get the public 404; app-looking paths send them to sign in. */
function Fallback() {
  const { user, ready } = useAuth()
  if (!ready) return <Loading />
  if (user) return <Navigate to="/" replace />
  const p = window.location.pathname
  return p === '/' || APP_PATHS.some((a) => a !== '/' && p.startsWith(a)) ? <Navigate to="/login" replace /> : <PublicNotFound />
}

function App() {
  const { user, ready } = useAuth()
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={ready && user ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="/cookie-preferences" element={<CookiePreferences />} />
        <Route path="/copyright" element={<Copyright />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/accessibility" element={<Accessibility />} />
        {ready && !user ? (
          <Route path="*" element={<Fallback />} />
        ) : (
          <Route element={<Protected><Shell /></Protected>}>
            <Route index element={<Overview />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:id" element={<ProjectDetail />} />
            <Route path="comparisons/:id" element={<Comparison />} />
            <Route path="changes/:id" element={<ChangeDetail />} />
            <Route path="reviews" element={<PendingOnly><ReviewQueue /></PendingOnly>} />
            <Route path="approved" element={<ApprovedFeed />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        )}
      </Routes>
    </Suspense>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <App />
          <Toaster />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
