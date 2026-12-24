import { useCallback, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Link2, Plus } from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { EmptyState, PageHeader } from '../components/ui'
import { useAppStore } from '../store'
import type { ConnectorStatus } from '../types'
import { formatRelative } from '../lib/utils'

const statusLabel: Record<ConnectorStatus, string> = {
  connected: '已连接',
  reauth: '需重新授权',
  disabled: '已停用',
  error: '连接失败',
}

const statusClass: Record<ConnectorStatus, string> = {
  connected: 'pill pill-success',
  reauth: 'pill pill-warning',
  disabled: 'pill pill-muted',
  error: 'pill pill-danger',
}

export function ConnectorsPage() {
  const { state, addConnector } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState('自定义 MCP')
  const [error, setError] = useState('')

  const closeCreate = useCallback(() => {
    setCreateOpen(false)
    setError('')
  }, [])

  const openCreate = () => {
    setName('')
    setKind('自定义 MCP')
    setError('')
    setCreateOpen(true)
  }

  const handleCreate = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('给连接器起一个能认出来的名字。')
      return
    }
    const connector = addConnector(name.trim(), `${kind} · 自定义连接`)
    setCreateOpen(false)
    notify('连接器已创建')
    navigate(`/connectors/${connector.id}`)
  }

  return (
    <div className="page connectors-page">
      <PageHeader
        eyebrow={state.department?.name ?? ''}
        title="连接器"
        description="让数字员工能读取信息、执行操作。每个能力都可以单独控制。"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            添加连接器
          </button>
        }
      />

      {state.connectors.length === 0 ? (
        <EmptyState
          icon={<Link2 size={22} strokeWidth={1.7} aria-hidden="true" />}
          title="还没有连接器"
          description="接入企业微信、招聘系统或自定义 MCP，让数字员工可以读取信息、执行操作。"
          action={
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
              添加连接器
            </button>
          }
        />
      ) : (
      <div className="connector-grid">
        {state.connectors.map((connector) => {
          const linked = state.employees.filter((employee) =>
            employee.connectorIds.includes(connector.id),
          )
          return (
            <Link
              to={`/connectors/${connector.id}`}
              className="connector-card"
              key={connector.id}
            >
              <div className="connector-card-head">
                <span className="connector-icon">
                  <Link2 size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className={statusClass[connector.status]}>{statusLabel[connector.status]}</span>
              </div>
              <h2>{connector.name}</h2>
              <p>{connector.description}</p>
              <div className="connector-card-meta">
                <span>{connector.tools.length} 个能力</span>
                <span>{linked.length} 位员工在用</span>
              </div>
              <div className="connector-card-foot">
                <span>
                  {connector.status === 'connected' && connector.expiresInDays
                    ? `授权 ${connector.expiresInDays} 天后过期`
                    : connector.lastTestedAt
                      ? `上次测试 ${formatRelative(connector.lastTestedAt)}`
                      : '尚未测试连接'}
                </span>
                <ChevronRight size={17} strokeWidth={1.8} className="row-chevron" aria-hidden="true" />
              </div>
            </Link>
          )
        })}
      </div>
      )}

      <Modal
        open={createOpen}
        title="添加连接器"
        description="先创建自定义连接器；授权和工具发现会在后续接入。"
        onClose={closeCreate}
        footer={
          <>
            <button type="button" className="btn" onClick={closeCreate}>
              取消
            </button>
            <button type="submit" form="create-connector-form" className="btn btn-primary">
              创建并继续
            </button>
          </>
        }
      >
        <form id="create-connector-form" onSubmit={handleCreate}>
          <label className="field">
            <span>名称</span>
            <input
              data-autofocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：内容发布系统"
              aria-invalid={Boolean(error)}
            />
          </label>
          <label className="field">
            <span>类型</span>
            <select value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="自定义 MCP">自定义 MCP</option>
              <option value="HTTP API">HTTP API</option>
            </select>
          </label>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </Modal>
    </div>
  )
}
