import { useEffect, useState } from 'react'
import {
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  Cpu,
  Home,
  Link2,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import { Avatar } from './ui'

const primaryNav = [
  { to: '/', label: '工作台', icon: Home, end: true },
  { to: '/chat', label: '对话', icon: MessageCircle },
  { to: '/employees', label: '数字员工', icon: Users },
  { to: '/knowledge', label: '知识库', icon: BookOpen },
  { to: '/connectors', label: '连接器', icon: Link2 },
  { to: '/tasks', label: '定时任务', icon: CalendarDays },
]

const lowerNav = [
  { to: '/settings/departments', label: '部门与成员', icon: Building2 },
  { to: '/settings/models', label: '模型服务', icon: Cpu },
  { to: '/settings/profile', label: '设置', icon: Settings },
]

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { state, logout, leaveDepartment } = useAppStore()
  const departmentName = state.department?.name ?? '未设置部门'
  const isSuperAdmin = state.auth?.kind === 'super_admin'
  const roleLabel =
    state.auth?.kind === 'super_admin'
      ? '超级管理员'
      : state.auth?.role === 'admin'
        ? '部门管理员'
        : '成员'

  const handleSwitchDepartment = () => {
    leaveDepartment()
    navigate('/departments')
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  return (
    <div className="app-shell">
      <aside
        id="app-sidebar"
        className={`sidebar${mobileOpen ? ' sidebar-open' : ''}`}
        aria-label="主导航"
      >
        <div className="sidebar-top">
          <Link to="/" className="brand" aria-label="数字员工平台首页">
            <span className="brand-mark" aria-hidden="true">
              数
            </span>
            <span>数字员工</span>
          </Link>
          <button
            type="button"
            className="sidebar-close icon-button"
            onClick={() => setMobileOpen(false)}
            aria-label="关闭导航"
          >
            <X size={18} />
          </button>
        </div>

        {isSuperAdmin ? (
          <button
            type="button"
            className="department-switcher department-switcher-button"
            aria-label={`切换部门，当前部门：${departmentName}`}
            onClick={handleSwitchDepartment}
          >
            <Building2 size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{departmentName}</span>
            <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : (
          <div className="department-switcher" aria-label="当前部门">
            <Building2 size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{departmentName}</span>
          </div>
        )}

        <nav className="sidebar-nav" aria-label="平台导航">
          {primaryNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
            >
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <nav className="sidebar-lower" aria-label="管理导航">
          {lowerNav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
            >
              <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-account">
          <Avatar name={state.auth?.name ?? '访客'} size="sm" />
          <div className="sidebar-account-copy">
            <strong>{state.auth?.name ?? '访客'}</strong>
            <small>{roleLabel}</small>
          </div>
          <button
            type="button"
            className="icon-button sidebar-logout"
            aria-label="退出登录"
            onClick={handleLogout}
          >
            <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

      </aside>

      {mobileOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="关闭导航"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <main className="app-main">
        <div className="mobile-bar">
          <button
            type="button"
            className="icon-button"
            aria-label="打开导航"
            aria-controls="app-sidebar"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="mobile-brand">
            <span className="brand-mark" aria-hidden="true">
              数
            </span>
            <span>数字员工</span>
          </Link>
          <span className="mobile-dept">{departmentName}</span>
        </div>
        <Outlet />
      </main>
    </div>
  )
}
