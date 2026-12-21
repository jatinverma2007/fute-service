import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './auth'
import Shell from './Shell'
import { Loading, Toaster } from './ui'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Comparison from './pages/Comparison'
import ChangeDetail from './pages/ChangeDetail'
import ReviewQueue from './pages/ReviewQueue'
import ApprovedFeed from './pages/ApprovedFeed'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

function Protected({ children }) {
  const { user, ready } = useAuth()
  if (!ready) return <Loading label="Opening the desk…" />
  return user ? children : <Navigate to="/login" replace />
}

function App() {
  const { user, ready } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={ready && user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protected><Shell /></Protected>}>
        <Route index element={<Overview />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="comparisons/:id" element={<Comparison />} />
        <Route path="changes/:id" element={<ChangeDetail />} />
        <Route path="reviews" element={<ReviewQueue />} />
        <Route path="approved" element={<ApprovedFeed />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
