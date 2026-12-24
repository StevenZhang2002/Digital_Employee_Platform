import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { useToast } from '../components/Toast'
import { SUPER_ADMIN_ACCOUNT } from '../data/seed'
import { useAppStore } from '../store'

const loginPoints = [
  { icon: Building2, text: '每个部门都有独立的数字员工和工作区' },
  { icon: ShieldCheck, text: '超级管理员可以进入或创建任意部门' },
  { icon: UserRound, text: '部门管理员登录后直接进入自己的部门' },
]

export function LoginPage() {
  const { login } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fillSuperAdmin = () => {
    setEmail(SUPER_ADMIN_ACCOUNT.email)
    setPassword(SUPER_ADMIN_ACCOUNT.password)
    setError('')
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('请输入邮箱和密码。')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await login(email, password)
      if (!result.ok) {
        setError(result.message)
        return
      }
      notify('登录成功')
      navigate(result.destination, { replace: true })
    } catch {
      setError('登录失败，请重试。')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="onboarding-page login-page">
      <header className="onboarding-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            数
          </span>
          <span>数字员工</span>
        </div>
        <div className="onboarding-env">
          <span className="dot dot-success" />
          平台服务 · 登录由后端验证
        </div>
      </header>

      <main className="login-shell">
        <section className="login-copy" aria-labelledby="login-title">
          <div className="eyebrow">登录</div>
          <h1 id="login-title">
            让每一位数字员工，
            <br />
            都有一份清楚的工作。
          </h1>
          <p>
            用超级管理员或部门管理员账号登录，继续管理数字员工、知识库和定时任务。
          </p>
          <div className="login-points">
            {loginPoints.map(({ icon: Icon, text }) => (
              <div className="login-point" key={text}>
                <span className="login-point-icon">
                  <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="onboarding-panel login-panel" aria-label="登录">
          <div className="onboarding-panel-label">账号登录</div>
          <div className="onboarding-panel-head">
            <span className="onboarding-step-icon">
              <KeyRound size={20} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <h2>欢迎回来</h2>
              <p>登录数字员工平台</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>邮箱</span>
              <input
                autoFocus
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (error) setError('')
                }}
                placeholder="name@company.cn"
                aria-invalid={Boolean(error)}
              />
            </label>
            <label className="field">
              <span>密码</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (error) setError('')
                }}
                placeholder="输入密码"
                aria-invalid={Boolean(error)}
              />
            </label>
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary login-submit" disabled={submitting}>
              {submitting ? '登录中…' : '登录'}
              <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </form>

          <div className="login-demo">
            <div>
              <div className="login-demo-title">
                <ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true" />
                <strong>超级管理员账号</strong>
              </div>
              <p>
                {SUPER_ADMIN_ACCOUNT.email} · {SUPER_ADMIN_ACCOUNT.password}
              </p>
            </div>
            <button type="button" className="btn btn-sm" onClick={fillSuperAdmin}>
              填入账号
            </button>
          </div>
          <p className="login-footnote">
            部门管理员请使用创建账号时填写的邮箱和密码。
          </p>
        </section>
      </main>

      <footer className="onboarding-footer">
        <span>数字员工平台 · 登录</span>
        <span>超级管理员与部门管理员使用同一入口登录</span>
      </footer>
    </div>
  )
}
