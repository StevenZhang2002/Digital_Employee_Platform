import { Link } from 'react-router-dom'
import { ChevronRight, MessageCircle, Plus } from 'lucide-react'
import { Avatar, EmptyState } from '../components/ui'
import { useAppStore } from '../store'
import {
  formatNextRun,
  formatRelative,
  formatRunTime,
  getNextRun,
  taskScheduleLabel,
  todayLabel,
} from '../lib/utils'

interface WorkAlert {
  id: string
  title: string
  meta: string
  to: string
}

export function WorkbenchPage() {
  const { state } = useAppStore()
  const activeEmployees = state.employees.filter((employee) => employee.status === 'active')
  const employeeById = new Map(state.employees.map((employee) => [employee.id, employee]))
  const roster = activeEmployees.slice(0, 4)

  const alerts: WorkAlert[] = []

  state.tasks.forEach((task) => {
    const latestRun = task.runs[0]
    if (!latestRun || latestRun.status !== 'failed') return
    const employee = employeeById.get(task.employeeId)
    alerts.push({
      id: `task-${task.id}`,
      title: `${task.name}运行失败`,
      meta: `${employee?.name ?? '数字员工'} · ${formatRunTime(latestRun.at)}${latestRun.error ? ` · ${latestRun.error}` : ''}`,
      to: `/tasks/${task.id}`,
    })
  })

  state.connectors.forEach((connector) => {
    const linked = state.employees.filter((employee) => employee.connectorIds.includes(connector.id))
    if (connector.status === 'reauth') {
      alerts.push({
        id: `connector-reauth-${connector.id}`,
        title: `${connector.name}需要重新授权`,
        meta: `影响 ${linked.length} 位数字员工`,
        to: `/connectors/${connector.id}`,
      })
    } else if (connector.status === 'connected' && connector.expiresInDays && connector.expiresInDays <= 3) {
      alerts.push({
        id: `connector-expire-${connector.id}`,
        title: `${connector.name}授权 ${connector.expiresInDays} 天后过期`,
        meta: `影响 ${linked.length} 位数字员工`,
        to: `/connectors/${connector.id}`,
      })
    }
  })

  const upcoming = state.tasks
    .filter((task) => task.enabled)
    .map((task) => ({ task, next: getNextRun(task) }))
    .filter((entry): entry is { task: typeof entry.task; next: Date } => entry.next !== null)
    .sort((a, b) => a.next.getTime() - b.next.getTime())
    .slice(0, 2)

  const recentSessions = [...state.sessions]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 3)

  return (
    <div className="page workbench-page">
      <header className="page-head">
        <div className="page-head-copy">
          <div className="eyebrow">{state.department?.name ?? ''}</div>
          <h1 className="page-title">工作台</h1>
          <div className="wb-subline">
            <span>{todayLabel()}</span>
            <span className="subline-status">
              <span className="dot dot-success" />
              {activeEmployees.length} 位数字员工已启用
            </span>
            {alerts.length > 0 ? (
              <span className="subline-attention">{alerts.length} 件需要你处理</span>
            ) : null}
          </div>
        </div>
        <div className="page-actions">
          <Link to="/employees/new" className="btn">
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            新建数字员工
          </Link>
          <Link to="/chat" className="btn btn-primary">
            <MessageCircle size={16} strokeWidth={1.8} aria-hidden="true" />
            开始对话
          </Link>
        </div>
      </header>

      <section className="wb-section" aria-labelledby="roster-heading">
        <div className="section-head">
          <h2 id="roster-heading" className="section-heading">
            你的数字员工
          </h2>
          <Link to="/employees" className="section-link">
            查看全部
          </Link>
        </div>
        {roster.length > 0 ? (
          <div className="employee-tile-grid">
            {roster.map((employee) => (
              <Link
                to={`/employees/${employee.id}`}
                className="employee-tile"
                key={employee.id}
                aria-label={`${employee.name}，${employee.role}`}
              >
                <Avatar name={employee.name} />
                <span className="employee-tile-copy">
                  <strong>{employee.name}</strong>
                  <small>{employee.role}</small>
                </span>
                <span className="dot dot-success employee-tile-dot" aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="还没有数字员工"
            description="创建第一位数字员工，再为它配置知识和外部能力。"
            action={
              <Link to="/employees/new" className="btn btn-primary">
                新建数字员工
              </Link>
            }
          />
        )}
      </section>

      <div className="wb-columns">
        <section className="wb-section" aria-labelledby="attention-heading">
          <div className="section-head">
            <h2 id="attention-heading" className="section-heading">
              需要你处理
            </h2>
            {alerts.length > 0 ? <span className="count-pill">{alerts.length}</span> : null}
          </div>
          {alerts.length > 0 ? (
            <div className="alert-list">
              {alerts.slice(0, 4).map((alert) => (
                <Link className="alert-row" to={alert.to} key={alert.id}>
                  <span className="alert-dot" aria-hidden="true" />
                  <span className="alert-copy">
                    <strong>{alert.title}</strong>
                    <small>{alert.meta}</small>
                  </span>
                  <ChevronRight size={17} strokeWidth={1.8} className="row-chevron" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="quiet-empty">今天没有需要你处理的事项。</p>
          )}
        </section>

        <section className="wb-section" aria-labelledby="upcoming-heading">
          <div className="section-head">
            <h2 id="upcoming-heading" className="section-heading">
              接下来的自动任务
            </h2>
            <Link to="/tasks" className="section-link">
              全部任务
            </Link>
          </div>
          {upcoming.length > 0 ? (
            <div className="agenda-list">
              {upcoming.map(({ task }) => {
                const employee = employeeById.get(task.employeeId)
                return (
                  <Link to={`/tasks/${task.id}`} className="agenda-row" key={task.id}>
                    <span className="agenda-when">{formatNextRun(task)}</span>
                    <span className="agenda-copy">
                      <strong>{task.name}</strong>
                      <small>
                        {employee?.name ?? '数字员工'} · {taskScheduleLabel(task)}
                      </small>
                    </span>
                    <ChevronRight size={17} strokeWidth={1.8} className="row-chevron" aria-hidden="true" />
                  </Link>
                )
              })}
            </div>
          ) : (
            <p className="quiet-empty">没有已启用的自动任务。</p>
          )}
        </section>
      </div>

      <section className="wb-section" aria-labelledby="recent-heading">
        <div className="section-head">
          <h2 id="recent-heading" className="section-heading">
            最近对话
          </h2>
          <Link to="/chat" className="section-link">
            全部
          </Link>
        </div>
        {recentSessions.length > 0 ? (
          <div className="recent-list">
            {recentSessions.map((session) => {
              const employee = employeeById.get(session.employeeId)
              return (
                <Link className="recent-row" to={`/chat/${session.id}`} key={session.id}>
                  <Avatar name={employee?.name ?? '?'} size="sm" />
                  <span className="recent-title">{session.title}</span>
                  <span className="recent-meta">
                    {employee?.name ?? '数字员工'} · {formatRelative(session.updatedAt)}
                  </span>
                  <ChevronRight size={17} strokeWidth={1.8} className="row-chevron" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        ) : (
          <p className="quiet-empty">还没有对话，去和新同事打个招呼吧。</p>
        )}
      </section>
    </div>
  )
}
