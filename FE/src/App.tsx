import { useEffect } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { House } from 'lucide-react'
import { AppShell } from './components/AppShell'
import { ToastProvider } from './components/Toast'
import { EmptyState } from './components/ui'
import { AppProvider, useAppStore } from './store'
import { ChatPage } from './pages/ChatPage'
import { ConnectorDetailPage } from './pages/ConnectorDetailPage'
import { ConnectorsPage } from './pages/ConnectorsPage'
import { DepartmentPickerPage } from './pages/DepartmentPickerPage'
import { EmployeeEditorPage } from './pages/EmployeeEditorPage'
import { EmployeesPage } from './pages/EmployeesPage'
import { KnowledgeDetailPage } from './pages/KnowledgeDetailPage'
import { KnowledgePage } from './pages/KnowledgePage'
import { LoginPage } from './pages/LoginPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { TaskEditorPage } from './pages/TaskEditorPage'
import { TasksPage } from './pages/TasksPage'
import { WorkbenchPage } from './pages/WorkbenchPage'
import {
  DepartmentsSettingsPage,
  ModelsSettingsPage,
  ProfileSettingsPage,
} from './pages/SettingsPages'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

function NotFoundPage() {
  return (
    <div className="page">
      <EmptyState
        icon={<House size={23} strokeWidth={1.6} aria-hidden="true" />}
        title="这个页面不存在"
        description="回到工作台，继续处理数字员工的工作。"
        action={
          <Link to="/" className="btn btn-primary">
            回到工作台
          </Link>
        }
      />
    </div>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<WorkbenchPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="chat/:sessionId" element={<ChatPage />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="employees/new" element={<EmployeeEditorPage mode="new" />} />
        <Route path="employees/:employeeId" element={<EmployeeEditorPage mode="edit" />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="knowledge/:knowledgeId" element={<KnowledgeDetailPage />} />
        <Route path="connectors" element={<ConnectorsPage />} />
        <Route path="connectors/:connectorId" element={<ConnectorDetailPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/new" element={<TaskEditorPage mode="new" />} />
        <Route path="tasks/:taskId" element={<TaskEditorPage mode="edit" />} />
        <Route path="settings" element={<Navigate to="/settings/profile" replace />} />
        <Route path="settings/departments" element={<DepartmentsSettingsPage />} />
        <Route path="settings/models" element={<ModelsSettingsPage />} />
        <Route path="settings/profile" element={<ProfileSettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

function AppGate() {
  const { state, authReady } = useAppStore()
  const location = useLocation()

  if (!authReady) {
    return (
      <div className="auth-boot" role="status" aria-live="polite">
        <span className="brand-mark" aria-hidden="true">
          数
        </span>
        <span>正在恢复登录…</span>
      </div>
    )
  }

  if (!state.auth) return <LoginPage />

  if (state.auth.kind === 'super_admin' && !state.activeDepartmentId) {
    if (state.nextStep === 'ONBOARDING' || location.pathname === '/onboarding') {
      return <OnboardingPage />
    }
    return <DepartmentPickerPage />
  }

  if (!state.department) return <LoginPage />
  return <AppRoutes />
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ToastProvider>
          <ScrollToTop />
          <AppGate />
        </ToastProvider>
      </AppProvider>
    </BrowserRouter>
  )
}
