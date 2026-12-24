import { useCallback, useState } from 'react'
import { Check, PlugZap, RotateCcw, ShieldCheck, UserRound } from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { Avatar, PageHeader } from '../components/ui'
import { MODEL_OPTIONS } from '../data/seed'
import { useAppStore } from '../store'

export function DepartmentsSettingsPage() {
  const { state } = useAppStore()
  const department = state.department
  const activeCount = state.employees.filter((employee) => employee.status === 'active').length
  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="管理"
        title="部门与成员"
        description="数字员工归部门所有，部门成员可以一起使用。"
      />
      <div className="settings-layout">
        <section className="form-card department-card">
          <div className="department-card-head">
            <div className="department-emblem">{department?.name.slice(0, 1) || '部'}</div>
            <div>
              <div className="eyebrow">当前部门</div>
              <h2>{department?.name ?? '未设置部门'}</h2>
            </div>
            <span className="pill pill-success">运行中</span>
          </div>
          <div className="department-stats">
            <div>
              <strong>{state.members.length}</strong>
              <span>位成员</span>
            </div>
            <div>
              <strong>{state.employees.length}</strong>
              <span>位数字员工</span>
            </div>
            <div>
              <strong>{activeCount}</strong>
              <span>位已启用</span>
            </div>
          </div>
          <p className="department-note">
            数字员工属于这个部门。部门管理员可以修改它的知识、连接器和定时任务，普通成员可以直接开始对话。
          </p>
        </section>

        <section className="form-card member-card">
          <div className="form-card-head compact">
            <h2>成员</h2>
            <p>成员角色决定谁可以管理数字员工。</p>
          </div>
          <div className="member-list">
            {state.members.map((member) => (
              <div className="member-row" key={member.id}>
                <Avatar name={member.name} />
                <div className="member-copy">
                  <strong>{member.name}</strong>
                  <small>
                    {member.title} · {member.email}
                  </small>
                </div>
                <span className={`pill ${member.role === 'admin' ? 'pill-neutral' : 'pill-muted'}`}>
                  {member.role === 'admin' ? '管理员' : '成员'}
                </span>
              </div>
            ))}
          </div>
          <div className="role-note">
            <ShieldCheck size={16} strokeWidth={1.8} aria-hidden="true" />
            <p>
              <strong>管理员</strong>可配置数字员工、模型和连接器；
              <strong>成员</strong>可使用本部门的数字员工和知识库。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

export function ModelsSettingsPage() {
  const notify = useToast()
  const [defaultModel, setDefaultModel] = useState(MODEL_OPTIONS[0])
  const [testing, setTesting] = useState(false)
  const [connected, setConnected] = useState(true)

  const testConnection = () => {
    setTesting(true)
    window.setTimeout(() => {
      setTesting(false)
      setConnected(true)
      notify('模型服务连接正常')
    }, 700)
  }

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="管理"
        title="模型服务"
        description="配置数字员工可以使用的模型来源。单个数字员工也可以覆盖默认模型。"
      />
      <div className="settings-layout">
        <section className="form-card provider-card">
          <div className="provider-head">
            <div className="provider-icon">
              <PlugZap size={20} strokeWidth={1.7} aria-hidden="true" />
            </div>
            <div>
              <div className="eyebrow">默认模型服务</div>
              <h2>团队 API</h2>
            </div>
            <span className={`pill ${connected ? 'pill-success' : 'pill-warning'}`}>
              {connected ? '连接正常' : '未连接'}
            </span>
          </div>
          <dl className="provider-meta">
            <div>
              <dt>接口地址</dt>
              <dd>https://api.example.com/v1</dd>
            </div>
            <div>
              <dt>API Key</dt>
              <dd>sk-••••••••••••••••</dd>
            </div>
            <div>
              <dt>可用模型</dt>
              <dd>{MODEL_OPTIONS.length} 个</dd>
            </div>
          </dl>
          <div className="provider-actions">
            <button type="button" className="btn" onClick={testConnection} disabled={testing}>
              {testing ? '测试中…' : '测试连接'}
            </button>
          </div>
        </section>

        <section className="form-card">
          <div className="form-card-head compact">
            <h2>默认模型</h2>
            <p>未单独指定模型的数字员工会使用这里的设置。</p>
          </div>
          <div className="model-options">
            {MODEL_OPTIONS.map((model) => {
              const active = defaultModel === model
              return (
                <button
                  type="button"
                  className={`model-option${active ? ' model-option-active' : ''}`}
                  key={model}
                  onClick={() => {
                    setDefaultModel(model)
                    notify(`默认模型已切换为 ${model}`)
                  }}
                >
                  <span>
                    <strong>{model}</strong>
                    <small>{active ? '当前默认模型' : '点击设为默认模型'}</small>
                  </span>
                  {active ? <Check size={17} strokeWidth={2} aria-hidden="true" /> : null}
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}

export function ProfileSettingsPage() {
  const { state, resetState } = useAppStore()
  const notify = useToast()
  const [resetOpen, setResetOpen] = useState(false)
  const closeReset = useCallback(() => setResetOpen(false), [])
  const auth = state.auth
  const currentMember =
    auth?.kind === 'member' ? state.members.find((member) => member.id === auth.id) : undefined
  const roleLabel =
    auth?.role === 'super_admin' ? '超级管理员' : auth?.role === 'admin' ? '部门管理员' : '成员'
  const displayName = auth?.name ?? '访客'
  const displayTitle =
    auth?.kind === 'super_admin' ? '平台超级管理员' : currentMember?.title ?? '成员'

  const confirmReset = () => {
    resetState()
    setResetOpen(false)
    notify('已清空本地数据并退出登录')
  }

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="管理"
        title="设置"
        description="你的账号信息，以及本地数据的管理。"
      />
      <div className="settings-layout settings-layout-single">
        <section className="form-card profile-card">
          <div className="profile-head">
            <Avatar name={displayName} size="xl" />
            <div>
              <div className="eyebrow">当前账号</div>
              <h2>{displayName}</h2>
              <p>{displayTitle}</p>
            </div>
          </div>
          <dl className="profile-meta">
            <div>
              <dt>邮箱</dt>
              <dd>{auth?.email ?? '—'}</dd>
            </div>
            <div>
              <dt>角色</dt>
              <dd>{roleLabel}</dd>
            </div>
            <div>
              <dt>所属部门</dt>
              <dd>
                {auth?.kind === 'super_admin'
                  ? '平台级（全部部门）'
                  : state.department?.name ?? '—'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="form-card demo-data-card">
          <div className="demo-data-icon">
            <UserRound size={21} strokeWidth={1.7} aria-hidden="true" />
          </div>
          <div className="demo-data-copy">
            <h2>本地工作区数据</h2>
            <p>
              账号和部门来自后端；数字员工、知识库、任务和对话保存在浏览器本地。清空只会删除本浏览器的本地数据并退出登录，不会删除后端的账号和部门。
            </p>
          </div>
          <button type="button" className="btn" onClick={() => setResetOpen(true)}>
            <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
            清空本地数据并退出
          </button>
        </section>
      </div>

      <Modal
        open={resetOpen}
        title="清空本地数据并退出？"
        description="本浏览器里的数字员工、知识库、任务、对话和本地工作区状态会被清空，并退出登录。后端的账号和部门不会受到影响。"
        onClose={closeReset}
        footer={
          <>
            <button type="button" className="btn" onClick={closeReset}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmReset}>
              清空并退出
            </button>
          </>
        }
      >
        <p className="reset-note">这个操作不会调用任何删除接口，也不会删除后端数据库里的账号和部门。</p>
      </Modal>
    </div>
  )
}
