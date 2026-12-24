import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Link2,
  Plus,
  Save,
  ShieldCheck,
} from 'lucide-react'
import { Avatar, EmptyState, PageHeader } from '../components/ui'
import { TrialChatDrawer } from '../components/TrialChatDrawer'
import { useToast } from '../components/Toast'
import { MODEL_OPTIONS } from '../data/seed'
import { useAppStore } from '../store'
import type { Employee, EmployeeStatus } from '../types'
import {
  formatNextRun,
  formatRelative,
  taskScheduleLabel,
} from '../lib/utils'

type Draft = Omit<Employee, 'id' | 'updatedAt' | 'departmentId'>

type EditorTab = 'basic' | 'instructions' | 'knowledge' | 'connectors' | 'tasks' | 'permissions'

const editorTabs: { id: EditorTab; label: string }[] = [
  { id: 'basic', label: '基本信息' },
  { id: 'instructions', label: '工作说明' },
  { id: 'knowledge', label: '知识与技能' },
  { id: 'connectors', label: '连接器' },
  { id: 'tasks', label: '定时任务' },
  { id: 'permissions', label: '权限' },
]

const wizardSteps = [
  { title: '基本信息', hint: '名字、岗位和一句话介绍' },
  { title: '工作说明', hint: '职责、边界和默认模型' },
  { title: '知识与连接', hint: '让它能用哪些资料和能力' },
  { title: '试聊与发布', hint: '确认设置，然后交给团队' },
]

function createEmptyDraft(department: string): Draft {
  return {
    name: '',
    role: '',
    department,
    description: '',
    greeting: '',
    systemPrompt: '',
    model: MODEL_OPTIONS[0],
    status: 'draft',
    knowledgeIds: [],
    connectorIds: [],
    prompts: [],
  }
}

function toDraft(employee: Employee): Draft {
  const { id: _id, updatedAt: _updatedAt, departmentId: _departmentId, ...draft } = employee
  return draft
}

function statusLabel(status: EmployeeStatus): string {
  return status === 'active' ? '已启用' : status === 'draft' ? '草稿' : '已停用'
}

function EmployeePreviewCard({ draft }: { draft: Draft }) {
  return (
    <aside className="employee-preview">
      <div className="eyebrow">用户打开新对话时看到</div>
      <div className="employee-preview-card">
        <Avatar name={draft.name || '新'} size="lg" />
        <strong>
          {draft.role || '数字员工'} · {draft.name || '未命名'}
        </strong>
        <small>{draft.department}</small>
        <p>{draft.description || '用一句话介绍它能帮用户做什么。'}</p>
        <span className="preview-start">开始对话 →</span>
      </div>
      <p className="preview-hint">试聊使用当前草稿，不会写入正式会话。</p>
    </aside>
  )
}

export function EmployeeEditorPage({ mode }: { mode: 'new' | 'edit' }) {
  const { employeeId } = useParams<{ employeeId: string }>()
  const { state, addEmployee, updateEmployee } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const isNew = mode === 'new'
  const employee = isNew ? undefined : state.employees.find((item) => item.id === employeeId)

  const [draft, setDraft] = useState<Draft>(() =>
    employee ? toDraft(employee) : createEmptyDraft(state.department?.name ?? ''),
  )
  const [tab, setTab] = useState<EditorTab>('basic')
  const [step, setStep] = useState(0)
  const [stepError, setStepError] = useState('')
  const [trialOpen, setTrialOpen] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isNew) {
      setDraft(createEmptyDraft(state.department?.name ?? ''))
      setTab('basic')
      setStep(0)
      setStepError('')
    } else if (employee) {
      setDraft(toDraft(employee))
    }
    // The route determines the edited record. Do not reset while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId, isNew])

  const closeTrial = useCallback(() => setTrialOpen(false), [])

  const trialEmployee: Employee = {
    ...draft,
    id: employee?.id ?? 'draft',
    departmentId: employee?.departmentId ?? state.activeDepartmentId ?? 'draft',
    name: draft.name.trim() || '未命名员工',
    updatedAt: employee?.updatedAt ?? new Date().toISOString(),
  }

  const knowledgeNames = draft.knowledgeIds
    .map((id) => state.knowledgeBases.find((knowledgeBase) => knowledgeBase.id === id)?.name)
    .filter((name): name is string => Boolean(name))

  const employeeTasks = useMemo(
    () =>
      employee
        ? state.tasks
            .filter((task) => task.employeeId === employee.id)
            .sort((a, b) => Number(b.enabled) - Number(a.enabled))
        : [],
    [employee, state.tasks],
  )

  if (!isNew && !employee) {
    return (
      <div className="page">
        <EmptyState
          title="没有找到这位数字员工"
          description="它可能已经被移除，或者链接有误。"
          action={
            <Link to="/employees" className="btn btn-primary">
              返回数字员工
            </Link>
          }
        />
      </div>
    )
  }

  const setField = <K extends keyof Draft>(field: K, value: Draft[K]) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  const validateIdentity = (): boolean => {
    if (!draft.name.trim() || !draft.role.trim()) {
      setStepError('请先填写姓名和岗位。')
      setTab('basic')
      setStep(0)
      window.requestAnimationFrame(() => nameInputRef.current?.focus())
      return false
    }
    setStepError('')
    return true
  }

  const handleSave = () => {
    if (!employee) return
    if (!validateIdentity()) return
    updateEmployee(employee.id, {
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      status: 'active',
    })
    setDraft((prev) => ({ ...prev, name: prev.name.trim(), role: prev.role.trim(), status: 'active' }))
    notify('已保存更改')
  }

  const handleCreate = (status: EmployeeStatus) => {
    if (!validateIdentity()) return
    const created = addEmployee({
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      status,
    })
    navigate(`/employees/${created.id}`, { replace: true })
    notify(status === 'active' ? '数字员工已发布' : '已保存为草稿')
  }

  const nextStep = () => {
    if (step === 0 && !validateIdentity()) return
    setStep((current) => Math.min(wizardSteps.length - 1, current + 1))
    window.scrollTo({ top: 0 })
  }

  const previousStep = () => {
    setStepError('')
    setStep((current) => Math.max(0, current - 1))
    window.scrollTo({ top: 0 })
  }

  const renderWizardStep = () => {
    if (step === 0) {
      return (
        <section className="form-card">
          <div className="form-card-head">
            <h2>先给这位同事一个身份</h2>
            <p>名字和岗位会出现在对话入口，也会决定它的工作语境。</p>
          </div>
          <div className="form-grid two">
            <label className="field">
              <span>姓名</span>
              <input
                id="employee-name"
                ref={nameInputRef}
                value={draft.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="例如：小简"
                aria-invalid={Boolean(stepError) && !draft.name.trim()}
              />
            </label>
            <label className="field">
              <span>岗位</span>
              <input
                value={draft.role}
                onChange={(event) => setField('role', event.target.value)}
                placeholder="例如：招聘专员"
                aria-invalid={Boolean(stepError) && !draft.role.trim()}
              />
            </label>
          </div>
          <label className="field">
            <span>所属部门</span>
            <select
              value={draft.department}
              onChange={(event) => setField('department', event.target.value)}
            >
              <option value={state.department?.name ?? draft.department}>
                {state.department?.name ?? draft.department}
              </option>
            </select>
          </label>
          <label className="field">
            <span>一句话介绍</span>
            <input
              value={draft.description}
              onChange={(event) => setField('description', event.target.value)}
              placeholder="描述它能帮用户完成什么工作"
            />
          </label>
          <label className="field">
            <span>对话开场白</span>
            <input
              value={draft.greeting}
              onChange={(event) => setField('greeting', event.target.value)}
              placeholder="例如：今天，要处理哪件招聘的事？"
            />
          </label>
          {stepError ? (
            <p className="form-error" role="alert">
              {stepError}
            </p>
          ) : null}
        </section>
      )
    }

    if (step === 1) {
      return (
        <section className="form-card">
          <div className="form-card-head">
            <h2>写清它怎么做这份工作</h2>
            <p>工作说明就是提示词。写清目标、做事顺序和不能越过的边界。</p>
          </div>
          <label className="field">
            <span>工作说明（提示词）</span>
            <textarea
              rows={7}
              value={draft.systemPrompt}
              onChange={(event) => setField('systemPrompt', event.target.value)}
              placeholder={`你是${draft.role || '一名数字员工'}。先确认目标，再检索相关资料；涉及外部写入前先请用户确认。`}
            />
          </label>
          <div className="form-grid two">
            <label className="field">
              <span>默认模型</span>
              <select value={draft.model} onChange={(event) => setField('model', event.target.value)}>
                {MODEL_OPTIONS.map((model) => (
                  <option value={model} key={model}>
                    {model}
                  </option>
                ))}
              </select>
            </label>
            <div className="field field-note">
              <span>小提示</span>
              <p>模型可以随时改；外部能力、知识库会在下一步绑定。</p>
            </div>
          </div>
          <label className="field">
            <span>示例任务（每行一条）</span>
            <textarea
              rows={3}
              value={draft.prompts.join('\n')}
              onChange={(event) =>
                setField(
                  'prompts',
                  event.target.value
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean),
                )
              }
              placeholder={'筛选本周 Java 简历\n准备 8 道面试题\n汇总面试反馈'}
            />
          </label>
        </section>
      )
    }

    if (step === 2) {
      return (
        <section className="form-card">
          <div className="form-card-head">
            <h2>把资料和能力交给它</h2>
            <p>可以先留空，发布后再回来绑定；有资料的数字员工回答会更准确。</p>
          </div>
          <div className="choice-section">
            <div className="field-label">知识库</div>
            <div className="choice-list">
              {state.knowledgeBases.map((knowledgeBase) => {
                const active = draft.knowledgeIds.includes(knowledgeBase.id)
                return (
                  <label className={`choice-row${active ? ' choice-row-active' : ''}`} key={knowledgeBase.id}>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(event) =>
                        setField(
                          'knowledgeIds',
                          event.target.checked
                            ? [...draft.knowledgeIds, knowledgeBase.id]
                            : draft.knowledgeIds.filter((id) => id !== knowledgeBase.id),
                        )
                      }
                    />
                    <span className="choice-icon">
                      <BookOpen size={17} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <span className="choice-copy">
                      <strong>{knowledgeBase.name}</strong>
                      <small>
                        {knowledgeBase.description} · {knowledgeBase.documents.length} 份文档
                      </small>
                    </span>
                    {active ? <Check size={17} strokeWidth={2} aria-hidden="true" /> : null}
                  </label>
                )
              })}
            </div>
          </div>
          <div className="choice-section">
            <div className="field-label">连接器</div>
            <div className="choice-list">
              {state.connectors.map((connector) => {
                const active = draft.connectorIds.includes(connector.id)
                return (
                  <label className={`choice-row${active ? ' choice-row-active' : ''}`} key={connector.id}>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(event) =>
                        setField(
                          'connectorIds',
                          event.target.checked
                            ? [...draft.connectorIds, connector.id]
                            : draft.connectorIds.filter((id) => id !== connector.id),
                        )
                      }
                    />
                    <span className="choice-icon">
                      <Link2 size={17} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <span className="choice-copy">
                      <strong>{connector.name}</strong>
                      <small>{connector.description} · {connector.tools.length} 个能力</small>
                    </span>
                    {active ? <Check size={17} strokeWidth={2} aria-hidden="true" /> : null}
                  </label>
                )
              })}
            </div>
          </div>
        </section>
      )
    }

    return (
      <section className="form-card wizard-review">
        <div className="form-card-head">
          <h2>准备好了</h2>
          <p>检查下面这些内容。发布后，部门成员就可以在“对话”里找到它。</p>
        </div>
        <div className="review-layout">
          <EmployeePreviewCard draft={draft} />
          <dl className="review-list">
            <div>
              <dt>知识库</dt>
              <dd>{knowledgeNames.length > 0 ? knowledgeNames.join('、') : '暂未绑定'}</dd>
            </div>
            <div>
              <dt>连接器</dt>
              <dd>
                {draft.connectorIds.length > 0
                  ? draft.connectorIds
                      .map((id) => state.connectors.find((connector) => connector.id === id)?.name)
                      .filter(Boolean)
                      .join('、')
                  : '暂未绑定'}
              </dd>
            </div>
            <div>
              <dt>默认模型</dt>
              <dd>{draft.model}</dd>
            </div>
            <div>
              <dt>所属部门</dt>
              <dd>{draft.department}</dd>
            </div>
          </dl>
        </div>
      </section>
    )
  }

  const renderEditTab = () => {
    if (tab === 'basic') {
      return (
        <section className="form-card">
          <div className="form-grid two">
            <label className="field">
              <span>姓名</span>
              <input value={draft.name} onChange={(event) => setField('name', event.target.value)} />
            </label>
            <label className="field">
              <span>岗位</span>
              <input value={draft.role} onChange={(event) => setField('role', event.target.value)} />
            </label>
          </div>
          <label className="field">
            <span>所属部门</span>
            <select
              value={draft.department}
              onChange={(event) => setField('department', event.target.value)}
            >
              <option value={state.department?.name ?? draft.department}>
                {state.department?.name ?? draft.department}
              </option>
            </select>
          </label>
          <label className="field">
            <span>一句话介绍</span>
            <input
              value={draft.description}
              onChange={(event) => setField('description', event.target.value)}
            />
          </label>
          <label className="field">
            <span>对话开场白</span>
            <input
              value={draft.greeting}
              onChange={(event) => setField('greeting', event.target.value)}
            />
          </label>
        </section>
      )
    }

    if (tab === 'instructions') {
      return (
        <section className="form-card">
          <label className="field">
            <span>工作说明（提示词）</span>
            <textarea
              rows={7}
              value={draft.systemPrompt}
              onChange={(event) => setField('systemPrompt', event.target.value)}
            />
          </label>
          <div className="form-grid two">
            <label className="field">
              <span>默认模型</span>
              <select value={draft.model} onChange={(event) => setField('model', event.target.value)}>
                {MODEL_OPTIONS.map((model) => (
                  <option value={model} key={model}>
                    {model}
                  </option>
                ))}
              </select>
            </label>
            <div className="field field-note">
              <span>提示词边界</span>
              <p>外部写入前先请求确认，结果要附带来源。</p>
            </div>
          </div>
          <label className="field">
            <span>示例任务（每行一条）</span>
            <textarea
              rows={4}
              value={draft.prompts.join('\n')}
              onChange={(event) =>
                setField(
                  'prompts',
                  event.target.value
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean),
                )
              }
            />
          </label>
        </section>
      )
    }

    if (tab === 'knowledge') {
      return (
        <section className="form-card">
          <div className="form-card-head compact">
            <h2>知识库</h2>
            <p>绑定后，小简会在回答前检索这些资料。</p>
          </div>
          <div className="choice-list">
            {state.knowledgeBases.map((knowledgeBase) => {
              const active = draft.knowledgeIds.includes(knowledgeBase.id)
              return (
                <label className={`choice-row${active ? ' choice-row-active' : ''}`} key={knowledgeBase.id}>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(event) =>
                      setField(
                        'knowledgeIds',
                        event.target.checked
                          ? [...draft.knowledgeIds, knowledgeBase.id]
                          : draft.knowledgeIds.filter((id) => id !== knowledgeBase.id),
                      )
                    }
                  />
                  <span className="choice-icon">
                    <BookOpen size={17} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="choice-copy">
                    <strong>{knowledgeBase.name}</strong>
                    <small>
                      {knowledgeBase.description} · {knowledgeBase.documents.length} 份文档
                    </small>
                  </span>
                  {active ? <Check size={17} strokeWidth={2} aria-hidden="true" /> : null}
                </label>
              )
            })}
          </div>
          <Link to="/knowledge" className="inline-link">
            管理知识库 <ChevronRight size={14} />
          </Link>
        </section>
      )
    }

    if (tab === 'connectors') {
      return (
        <section className="form-card">
          <div className="form-card-head compact">
            <h2>连接器</h2>
            <p>只勾选它真正需要的能力来源；具体哪些操作可用，在连接器详情里单独设置。</p>
          </div>
          <div className="choice-list">
            {state.connectors.map((connector) => {
              const active = draft.connectorIds.includes(connector.id)
              return (
                <label className={`choice-row${active ? ' choice-row-active' : ''}`} key={connector.id}>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(event) =>
                      setField(
                        'connectorIds',
                        event.target.checked
                          ? [...draft.connectorIds, connector.id]
                          : draft.connectorIds.filter((id) => id !== connector.id),
                      )
                    }
                  />
                  <span className="choice-icon">
                    <Link2 size={17} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="choice-copy">
                    <strong>{connector.name}</strong>
                    <small>
                      {connector.description} · {connector.tools.length} 个能力
                    </small>
                  </span>
                  {connector.status === 'reauth' ? (
                    <span className="pill pill-warning">需重新授权</span>
                  ) : connector.status === 'disabled' ? (
                    <span className="pill pill-muted">已停用</span>
                  ) : active ? (
                    <Check size={17} strokeWidth={2} aria-hidden="true" />
                  ) : null}
                </label>
              )
            })}
          </div>
          <Link to="/connectors" className="inline-link">
            管理连接器 <ChevronRight size={14} />
          </Link>
        </section>
      )
    }

    if (tab === 'tasks') {
      return (
        <section className="form-card">
          <div className="form-card-head compact">
            <h2>定时任务</h2>
            <p>这个数字员工按计划自动完成的工作。</p>
          </div>
          {employeeTasks.length > 0 ? (
            <div className="task-link-list">
              {employeeTasks.map((task) => (
                <Link to={`/tasks/${task.id}`} className="task-link-row" key={task.id}>
                  <span className="task-link-icon">
                    <CalendarDays size={17} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="task-link-copy">
                    <strong>{task.name}</strong>
                    <small>
                      {taskScheduleLabel(task)} · 下次运行：{formatNextRun(task)}
                    </small>
                  </span>
                  <span className={`pill ${task.enabled ? 'pill-success' : 'pill-muted'}`}>
                    {task.enabled ? '已启用' : '已暂停'}
                  </span>
                  <ChevronRight size={17} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="quiet-empty">还没有为它设置定时任务。</p>
          )}
          <Link to={`/tasks/new?employee=${employee?.id ?? ''}`} className="btn btn-sm">
            <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
            新建定时任务
          </Link>
        </section>
      )
    }

    return (
      <section className="form-card permission-card">
        <div className="permission-icon">
          <ShieldCheck size={22} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <div>
          <h2>部门内可见</h2>
          <p>
            这个数字员工属于 <strong>{draft.department}</strong>
            ，部门内成员可以在对话里找到它。更细的成员授权和审批策略会在后端接入后开放。
          </p>
          <span className="pill pill-neutral">当前范围：{draft.department}成员</span>
        </div>
      </section>
    )
  }

  if (isNew) {
    return (
      <div className="page employee-editor-page">
        <PageHeader
          eyebrow={
            <span className="back-crumb">
              <Link to="/employees">数字员工</Link>
              <ChevronRight size={13} />
              新建
            </span>
          }
          title="新建数字员工"
          description="分四步完成。中间可以随时回到上一步修改。"
        />
        <ol className="wizard-steps" aria-label="创建步骤">
          {wizardSteps.map((item, index) => (
            <li
              key={item.title}
              className={`wizard-step${index === step ? ' wizard-step-active' : ''}${index < step ? ' wizard-step-done' : ''}`}
              aria-current={index === step ? 'step' : undefined}
            >
              <span className="wizard-step-no">{index < step ? <Check size={13} /> : index + 1}</span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.hint}</small>
              </span>
            </li>
          ))}
        </ol>
        <div className="wizard-body">{renderWizardStep()}</div>
        <div className="wizard-actions">
          <div>
            {step > 0 ? (
              <button type="button" className="btn" onClick={previousStep}>
                上一步
              </button>
            ) : (
              <Link to="/employees" className="btn btn-ghost">
                取消
              </Link>
            )}
          </div>
          <div className="wizard-actions-right">
            {step === wizardSteps.length - 1 ? (
              <>
                <button type="button" className="btn" onClick={() => handleCreate('draft')}>
                  存为草稿
                </button>
                <button type="button" className="btn btn-primary" onClick={() => handleCreate('active')}>
                  发布数字员工
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={nextStep}>
                下一步
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page employee-editor-page">
      <header className="editor-head">
        <div className="editor-head-main">
          <Avatar name={draft.name || '新'} size="xl" />
          <div>
            <div className="eyebrow">
              <Link to="/employees">数字员工</Link> / {draft.role || '未分类'}
            </div>
            <div className="editor-title-line">
              <h1>{draft.role || '数字员工'} · {draft.name || '未命名'}</h1>
              <span className={`pill ${draft.status === 'active' ? 'pill-success' : 'pill-neutral'}`}>
                {statusLabel(draft.status)}
              </span>
            </div>
            <p className="editor-meta">
              {draft.department} · 上次保存 {employee ? formatRelative(employee.updatedAt) : '刚刚'}
            </p>
          </div>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={() => setTrialOpen(true)}>
            试聊
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <Save size={15} strokeWidth={1.8} aria-hidden="true" />
            {draft.status === 'active' ? '保存更改' : '保存并发布'}
          </button>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="数字员工配置">
        {editorTabs.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab${tab === item.id ? ' tab-active' : ''}`}
            key={item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="config-layout">
        <div className="config-main">
          {stepError ? (
            <p className="form-error" role="alert">
              {stepError}
            </p>
          ) : null}
          {renderEditTab()}
        </div>
        <div className="config-side">
          <EmployeePreviewCard draft={draft} />
        </div>
      </div>

      <div className="editor-bottom-links">
        <Link to="/employees" className="inline-link">
          <ArrowLeft size={14} />
          返回数字员工
        </Link>
      </div>

      <TrialChatDrawer
        employee={trialEmployee}
        knowledgeNames={knowledgeNames}
        open={trialOpen}
        onClose={closeTrial}
      />
    </div>
  )
}
