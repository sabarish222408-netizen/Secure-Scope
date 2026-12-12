import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import {
  AuthServiceUnavailablePage,
  ForgotPasswordPage,
  LoginPage,
  ProtectedDashboardPage,
  RegisterPage,
} from './auth/AuthPages'
import { SiteLayout } from './components/SiteLayout'
import { ScanHistoryProvider } from './context/ScanHistoryProvider'
import { AboutPage } from './pages/AboutPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import { LearningPage } from './pages/LearningPage'
import { ToolsPage } from './pages/ToolsPage'
import { UrlCheckerPage } from './pages/UrlCheckerPage'
import './App.css'

function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <main className="auth-page">
        <p className="auth-loading" role="status">Verifying your session…</p>
      </main>
    )
  }

  if (status === 'unavailable') {
    return <AuthServiceUnavailablePage />
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <ProtectedDashboardPage />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScanHistoryProvider>
          <Routes>
            <Route element={<SiteLayout><Outlet /></SiteLayout>}>
              <Route path="/" element={<HomePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/url-checker" element={<UrlCheckerPage />} />
              <Route path="/learning" element={<LearningPage />} />
              <Route path="/tools" element={<ToolsPage />} />
              <Route path="/about" element={<AboutPage />} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/workspace" element={<ProtectedRoute />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ScanHistoryProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
