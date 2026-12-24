import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, LogOut, Plus } from 'lucide-react'
import { useToast } from '../components/Toast'
import { ApiError, apiListDepartments } from '../lib/api'
import { useAppStore } from '../store'
import type { DepartmentSummary } from '../types'

export function DepartmentPickerPage() {
  const { state, enterDepartment, logout } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [departments, setDepartments] = useState<DepartmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDepartments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setDepartments(await apiListDepartments())
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        logout()
        navigate('/login', { replace: true })
        return
      }
      setError(
        loadError instanceof ApiError
          ? loadError.message
          : '部门列表加载失败，请稍后重试。',
      )
    } finally {
      setLoading(false)
    }
  }, [logout, navigate])

  useEffect(() => {
    void loadDepartments()
  }, [loadDepartments])

  const handleEnter = (department: DepartmentSummary) => {
    enterDepartment(department)
    navigate('/', { replace: true })
  }

  const handleLogout = () => {
    logout()
    notify('已退出登录')
    navigate('/login', { replace: true })
  }

  return (
    <div className="onboarding-page department-picker-page">
      <header className="onboarding-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            数
          </span>
          <span>数字员工</span>
        </div>
        <div className="picker-user">
          <span className="pill pill-neutral">超级管理员</span>
          <span>{state.auth?.name}</span>
          <button type="button" className="btn btn-sm btn-ghost" onClick={handleLogout}>
            <LogOut size={14} strokeWidth={1.8} aria-hidden="true" />
            退出登录
          </button>
        </div>
      </header>

      <main className="department-picker-shell" aria-busy={loading}>
        <div className="department-picker-head">
          <div className="eyebrow">超级管理员</div>
          <h1>选择要进入的部门</h1>
          <p>每个部门都有独立的数字员工、知识库、连接器和定时任务。</p>
        </div>

        {loading ? (
          <div className="picker-message" role="status">
            正在加载部门…
          </div>
        ) : error ? (
          <div className="picker-message picker-message-error" role="alert">
            <p>{error}</p>
            <button type="button" className="btn" onClick={() => void loadDepartments()}>
              重试
            </button>
          </div>
        ) : (
          <div className="department-picker-grid">
            {departments.map((department) => (
              <button
                type="button"
                className="department-picker-card"
                key={department.id}
                onClick={() => handleEnter(department)}
              >
                <span className="department-picker-card-top">
                  <span className="department-picker-emblem" aria-hidden="true">
                    {department.name.slice(0, 1)}
                  </span>
                  <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="department-picker-name">{department.name}</span>
                <span className="department-picker-admin">
                  {department.adminName ? `管理员 · ${department.adminName}` : '尚未设置管理员'}
                </span>
                <span className="department-picker-stats">
                  <span>{department.memberCount} 位成员</span>
                  <span>{department.employeeCount} 位数字员工</span>
                </span>
                <span className="department-picker-enter">
                  进入部门
                  <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
                </span>
              </button>
            ))}

            <button
              type="button"
              className="department-picker-card department-picker-add"
              onClick={() => navigate('/onboarding')}
            >
              <span className="department-add-plus" aria-hidden="true">
                <Plus size={25} strokeWidth={1.7} />
              </span>
              <span className="department-picker-name">新建部门</span>
              <span className="department-picker-admin">创建部门和对应的管理员</span>
              <span className="department-picker-enter">
                开始创建
                <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </button>
          </div>
        )}
      </main>

      <footer className="onboarding-footer">
        <span>
          {loading
            ? '正在加载部门…'
            : error
              ? '部门加载失败'
              : `共 ${departments.length} 个部门`}
        </span>
        <span>{state.auth?.email}</span>
      </footer>
    </div>
  )
}
