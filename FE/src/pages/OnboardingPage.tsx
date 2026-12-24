import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CircleCheck,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useToast } from '../components/Toast'
import { ApiError } from '../lib/api'
import { useAppStore } from '../store'

type FieldName = 'departmentName' | 'adminName' | 'adminEmail' | 'password' | 'confirmPassword'
type FieldErrors = Partial<Record<FieldName, string>>

const steps = [
  { title: '创建部门', hint: '给工作区一个归属' },
  { title: '创建管理员', hint: '让一个人先管理起来' },
  { title: '完成设置', hint: '确认信息并进入工作台' },
]

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function OnboardingPage() {
  const { state, completeOnboarding } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [departmentName, setDepartmentName] = useState('')
  const [adminName, setAdminName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const validateDepartment = (): boolean => {
    const nextErrors: FieldErrors = {}
    if (!departmentName.trim()) nextErrors.departmentName = '请填写部门名称。'
    else if (departmentName.trim().length > 100) nextErrors.departmentName = '部门名称不能超过 100 个字。'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const validateAdmin = (): boolean => {
    const nextErrors: FieldErrors = {}
    if (!adminName.trim()) nextErrors.adminName = '请填写管理员姓名。'
    if (!adminEmail.trim()) nextErrors.adminEmail = '请填写工作邮箱。'
    else if (!isValidEmail(adminEmail.trim())) nextErrors.adminEmail = '请输入有效的邮箱地址。'
    if (password.length < 8) nextErrors.password = '密码至少需要 8 位。'
    if (!confirmPassword) nextErrors.confirmPassword = '请再次输入密码。'
    else if (password && confirmPassword !== password) nextErrors.confirmPassword = '两次输入的密码不一致。'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const goToStep = (nextStep: number) => {
    setErrors({})
    setSubmitError('')
    setStep(nextStep)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (step === 0) {
      if (validateDepartment()) goToStep(1)
      return
    }
    if (step === 1) {
      if (validateAdmin()) goToStep(2)
      return
    }
    if (!validateDepartment() || !validateAdmin()) return
    setSubmitting(true)
    setSubmitError('')
    try {
      await completeOnboarding(departmentName.trim(), adminName.trim(), adminEmail.trim(), password)
      notify('部门和管理员已创建，开始配置你的工作区吧')
      navigate('/', { replace: true })
    } catch (error) {
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : '无法创建部门和管理员，请检查后端服务后重试。',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const errorFor = (field: FieldName) =>
    errors[field] ? (
      <p className="form-error" id={`${field}-error`} role="alert">
        {errors[field]}
      </p>
    ) : null

  return (
    <div className="onboarding-page">
      <header className="onboarding-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            数
          </span>
          <span>数字员工</span>
        </div>
        <div className="onboarding-env">
          <span className="dot dot-success" />
          首次设置 · 部门和账号将保存到平台
        </div>
      </header>

      <main className="onboarding-shell">
        <section className="onboarding-copy" aria-labelledby="onboarding-title">
          <div className="eyebrow">首次设置</div>
          <h1 id="onboarding-title">
            先把部门建好，
            <br />
            再开始你的数字团队。
          </h1>
          <p>
            部门是工作区的起点。数字员工、知识库、连接器和定时任务都会归属于这个部门。
            管理员可以继续配置平台，其他成员之后再加入。
          </p>
          <ol className="onboarding-step-list" aria-label="首次设置步骤">
            {steps.map((item, index) => (
              <li
                key={item.title}
                className={`onboarding-step${index === step ? ' onboarding-step-active' : ''}${index < step ? ' onboarding-step-done' : ''}`}
                aria-current={index === step ? 'step' : undefined}
              >
                <span className="onboarding-step-no">
                  {index < step ? <Check size={15} strokeWidth={2.2} /> : index + 1}
                </span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.hint}</small>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="onboarding-panel" aria-live="polite">
          <div className="onboarding-panel-top">
            <span className="onboarding-panel-label">
              第 {step + 1} 步，共 {steps.length} 步
            </span>
            {state.auth?.kind === 'super_admin' && state.nextStep === 'DEPARTMENT_PICKER' ? (
              <button type="button" className="inline-link" onClick={() => navigate('/departments')}>
                返回部门列表
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {step === 0 ? (
              <>
                <div className="onboarding-panel-head">
                  <span className="onboarding-step-icon">
                    <Building2 size={20} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>创建部门</h2>
                    <p>部门名称会显示在侧边栏、成员设置和数字员工的归属信息里。</p>
                  </div>
                </div>
                <label className="field">
                  <span>部门名称</span>
                  <input
                    autoFocus
                    value={departmentName}
                    onChange={(event) => {
                      setDepartmentName(event.target.value)
                      if (errors.departmentName) setErrors((prev) => ({ ...prev, departmentName: undefined }))
                    }}
                    placeholder="例如：人力资源部"
                    maxLength={100}
                    aria-invalid={Boolean(errors.departmentName)}
                    aria-describedby={errors.departmentName ? 'departmentName-error' : undefined}
                  />
                </label>
                {errorFor('departmentName')}
                <div className="onboarding-hint">
                  <Building2 size={15} strokeWidth={1.8} aria-hidden="true" />
                  <p>先创建一个部门就够了。之后可以继续添加成员和数字员工。</p>
                </div>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <div className="onboarding-panel-head">
                  <span className="onboarding-step-icon">
                    <UserRound size={20} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>创建管理员</h2>
                    <p>这个账号将负责配置数字员工、模型、连接器和成员。</p>
                  </div>
                </div>
                <label className="field">
                  <span>姓名</span>
                  <input
                    autoFocus
                    autoComplete="name"
                    value={adminName}
                    onChange={(event) => {
                      setAdminName(event.target.value)
                      if (errors.adminName) setErrors((prev) => ({ ...prev, adminName: undefined }))
                    }}
                    placeholder="例如：王经理"
                    aria-invalid={Boolean(errors.adminName)}
                    aria-describedby={errors.adminName ? 'adminName-error' : undefined}
                  />
                </label>
                {errorFor('adminName')}
                <label className="field">
                  <span>工作邮箱</span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={adminEmail}
                    onChange={(event) => {
                      setAdminEmail(event.target.value)
                      if (errors.adminEmail) setErrors((prev) => ({ ...prev, adminEmail: undefined }))
                    }}
                    placeholder="admin@company.com"
                    aria-invalid={Boolean(errors.adminEmail)}
                    aria-describedby={errors.adminEmail ? 'adminEmail-error' : undefined}
                  />
                </label>
                {errorFor('adminEmail')}
                <div className="onboarding-form-row">
                  <div>
                    <label className="field">
                      <span>设置密码</span>
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value)
                          if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
                        }}
                        placeholder="至少 8 位"
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={errors.password ? 'password-error' : undefined}
                      />
                    </label>
                    {errorFor('password')}
                  </div>
                  <div>
                    <label className="field">
                      <span>确认密码</span>
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value)
                          if (errors.confirmPassword) {
                            setErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                          }
                        }}
                        placeholder="再输入一次"
                        aria-invalid={Boolean(errors.confirmPassword)}
                        aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                      />
                    </label>
                    {errorFor('confirmPassword')}
                  </div>
                </div>
                <div className="onboarding-hint onboarding-hint-security">
                  <ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true" />
                  <p>密码会发送到后端，并以 BCrypt 哈希保存，不会以明文写入数据库。</p>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="onboarding-panel-head">
                  <span className="onboarding-step-icon onboarding-step-icon-success">
                    <CircleCheck size={20} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>确认并完成</h2>
                    <p>确认后会进入属于「{departmentName.trim()}」的工作台。</p>
                  </div>
                </div>
                <div className="onboarding-summary">
                  <div className="onboarding-summary-row">
                    <span>部门</span>
                    <strong>{departmentName.trim()}</strong>
                  </div>
                  <div className="onboarding-summary-row">
                    <span>管理员</span>
                    <span className="onboarding-summary-person">
                      <strong>{adminName.trim()}</strong>
                      <small>{adminEmail.trim().toLowerCase()}</small>
                    </span>
                  </div>
                  <div className="onboarding-summary-row">
                    <span>权限</span>
                    <span className="pill pill-neutral">部门管理员</span>
                  </div>
                </div>
                <div className="onboarding-hint">
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                  <p>创建后，可以继续添加成员、配置模型，并创建第一位数字员工。</p>
                </div>
              </>
            ) : null}

            {submitError ? (
              <p className="form-error onboarding-submit-error" role="alert">
                {submitError}
              </p>
            ) : null}

            <div className="onboarding-actions">
              {step > 0 ? (
                <button type="button" className="btn" onClick={() => goToStep(step - 1)}>
                  <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
                  上一步
                </button>
              ) : (
                <span />
              )}
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {step === steps.length - 1 ? '完成设置，进入工作台' : '继续'}
                <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      </main>

      <footer className="onboarding-footer">
        <span>数字员工平台 · 首次设置</span>
        <span>创建部门 → 设置管理员 → 进入工作台</span>
      </footer>
    </div>
  )
}
