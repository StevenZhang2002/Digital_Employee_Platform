import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CircleAlert,
  Link2,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useToast } from '../components/Toast'
import { Avatar, EmptyState, Switch } from '../components/ui'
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

export function ConnectorDetailPage() {
  const { connectorId } = useParams<{ connectorId: string }>()
  const { state, updateConnector, updateConnectorTool } = useAppStore()
  const notify = useToast()
  const connector = state.connectors.find((item) => item.id === connectorId)
  const [testing, setTesting] = useState(false)

  if (!connector) {
    return (
      <div className="page">
        <EmptyState
          title="没有找到这个连接器"
          description="它可能已经被移除，或者链接有误。"
          action={
            <Link to="/connectors" className="btn btn-primary">
              返回连接器
            </Link>
          }
        />
      </div>
    )
  }

  const linkedEmployees = state.employees.filter((employee) =>
    employee.connectorIds.includes(connector.id),
  )

  const testConnection = () => {
    setTesting(true)
    window.setTimeout(() => {
      setTesting(false)
      updateConnector(connector.id, { lastTestedAt: new Date().toISOString() })
      if (connector.status === 'reauth' || connector.status === 'error') {
        notify('连接测试未通过，请先重新授权')
      } else if (connector.status === 'disabled') {
        notify('连接器当前已停用')
      } else {
        notify('连接正常')
      }
    }, 700)
  }

  const authorizeAgain = () => {
    updateConnector(connector.id, {
      status: 'connected',
      expiresInDays: 30,
      lastTestedAt: new Date().toISOString(),
    })
    notify('已完成重新授权')
  }

  return (
    <div className="page connector-detail-page">
      <header className="connector-detail-head">
        <div>
          <div className="eyebrow">
            <Link to="/connectors">连接器</Link>
          </div>
          <div className="connector-title-line">
            <h1>{connector.name}</h1>
            <span className={statusClass[connector.status]}>{statusLabel[connector.status]}</span>
          </div>
          <p className="page-description">{connector.description}</p>
          <div className="connector-meta-line">
            <span>
              <Link2 size={14} strokeWidth={1.8} aria-hidden="true" />
              {connector.tools.length} 个能力
            </span>
            <span>
              <Users size={14} strokeWidth={1.8} aria-hidden="true" />
              {linkedEmployees.length} 位数字员工在用
            </span>
            {connector.lastTestedAt ? (
              <span>上次测试：{formatRelative(connector.lastTestedAt)}</span>
            ) : null}
          </div>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={testConnection} disabled={testing}>
            <RefreshCw size={15} strokeWidth={1.8} aria-hidden="true" />
            {testing ? '测试中…' : '测试连接'}
          </button>
          {connector.status === 'reauth' || connector.status === 'error' ? (
            <button type="button" className="btn btn-primary" onClick={authorizeAgain}>
              重新授权
            </button>
          ) : null}
        </div>
      </header>

      {connector.status === 'reauth' || connector.status === 'error' ? (
        <div className="connector-alert connector-alert-warning" role="status">
          <CircleAlert size={17} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <strong>这个连接器的授权已失效</strong>
            <p>依赖它的查询和定时任务会失败。重新授权后就能恢复。</p>
          </div>
        </div>
      ) : connector.status === 'connected' &&
        connector.expiresInDays !== undefined &&
        connector.expiresInDays <= 3 ? (
        <div className="connector-alert connector-alert-warning" role="status">
          <CircleAlert size={17} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <strong>授权将在 {connector.expiresInDays} 天后过期</strong>
            <p>到期后数字员工无法继续使用这个连接器，请提前重新授权。</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={authorizeAgain}>
            重新授权
          </button>
        </div>
      ) : connector.status === 'disabled' ? (
        <div className="connector-alert connector-alert-muted" role="status">
          <CircleAlert size={17} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <strong>连接器已停用</strong>
            <p>数字员工现在不能使用它的任何能力。</p>
          </div>
        </div>
      ) : null}

      <div className="connector-detail-layout">
        <section className="connector-tools" aria-labelledby="connector-tools-title">
          <div className="detail-section-head">
            <div>
              <div className="eyebrow">能力与授权</div>
              <h2 id="connector-tools-title">给数字员工的能力</h2>
            </div>
            <span className="panel-hint">每个能力单独开关</span>
          </div>
          <p className="detail-section-desc">
            只读能力可以直接使用；写入类能力可以要求每次执行前向你确认。
          </p>
          <div className="tool-settings">
            {connector.tools.map((tool) => (
              <div className="tool-setting" key={tool.id}>
                <div className="tool-setting-main">
                  <span className="tool-setting-icon">
                    <Link2 size={16} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{tool.name}</strong>
                    <small>
                      {tool.mode === 'read' ? '只读' : '写入'}
                      {tool.enabled && tool.mode === 'write' && tool.confirm
                        ? ' · 每次执行前向你确认'
                        : ''}
                    </small>
                  </div>
                </div>
                <Switch
                  checked={tool.enabled}
                  label={`${tool.enabled ? '停用' : '启用'}${tool.name}`}
                  onChange={(next) => {
                    updateConnectorTool(connector.id, tool.id, {
                      enabled: next,
                      ...(next && tool.mode === 'write' ? { confirm: true } : {}),
                    })
                    notify(next ? `已启用「${tool.name}」` : `已停用「${tool.name}」`)
                  }}
                />
                {tool.enabled && tool.mode === 'write' ? (
                  <div className="confirm-setting">
                    <label htmlFor={`confirm-${tool.id}`}>每次执行前向我确认</label>
                    <Switch
                      checked={tool.confirm}
                      label={`${tool.name}每次执行前确认`}
                      onChange={(next) =>
                        updateConnectorTool(connector.id, tool.id, { confirm: next })
                      }
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        <aside className="connector-side">
          <section className="side-card">
            <div className="eyebrow">正在使用</div>
            <h2>使用它的数字员工</h2>
            {linkedEmployees.length > 0 ? (
              <div className="connector-employee-list">
                {linkedEmployees.map((employee) => (
                  <Link to={`/employees/${employee.id}`} className="connector-employee" key={employee.id}>
                    <Avatar name={employee.name} size="sm" />
                    <span>
                      <strong>{employee.name}</strong>
                      <small>{employee.role}</small>
                    </span>
                    <span className="row-chevron">›</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="quiet-empty">还没有数字员工使用这个连接器。</p>
            )}
          </section>

          <section className="side-card side-card-security">
            <div className="security-icon">
              <ShieldCheck size={19} strokeWidth={1.7} aria-hidden="true" />
            </div>
            <div>
              <strong>凭据已安全保存</strong>
              <p>页面不会回显明文。只把开启的能力交给绑定它的数字员工。</p>
            </div>
          </section>
        </aside>
      </div>

      <div className="page-bottom-link">
        <Link to="/connectors" className="inline-link">
          <ArrowLeft size={14} aria-hidden="true" />
          返回连接器
        </Link>
      </div>
    </div>
  )
}
