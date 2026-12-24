import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, Plus } from 'lucide-react'
import { Avatar, EmptyState, PageHeader, Switch } from '../components/ui'
import { useToast } from '../components/Toast'
import { useAppStore } from '../store'
import {
  formatNextRun,
  formatRunTime,
  taskScheduleLabel,
} from '../lib/utils'

export function TasksPage() {
  const { state, updateTask } = useAppStore()
  const notify = useToast()
  const employeeById = new Map(state.employees.map((employee) => [employee.id, employee]))

  return (
    <div className="page tasks-page">
      <PageHeader
        eyebrow={state.department?.name ?? ''}
        title="定时任务"
        description="让数字员工按计划自动完成工作。每次运行都会生成一份可回看的会话。"
        actions={
          <Link to="/tasks/new" className="btn btn-primary">
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            新建定时任务
          </Link>
        }
      />

      {state.tasks.length > 0 ? (
        <div className="task-list">
          {state.tasks.map((task) => {
            const employee = employeeById.get(task.employeeId)
            const lastRun = task.runs[0]
            return (
              <article className={`task-row${task.enabled ? '' : ' task-row-paused'}`} key={task.id}>
                <Link to={`/tasks/${task.id}`} className="task-row-main">
                  <span className="task-row-icon">
                    <CalendarDays size={19} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="task-row-copy">
                    <span className="task-row-title">
                      <strong>{task.name}</strong>
                      {lastRun?.status === 'failed' && task.enabled ? (
                        <span className="pill pill-warning">上次失败</span>
                      ) : null}
                    </span>
                    <small>
                      {employee ? (
                        <>
                          <Avatar name={employee.name} size="sm" />
                          {employee.name} · {employee.role}
                        </>
                      ) : (
                        '未知员工'
                      )}
                    </small>
                  </span>
                  <span className="task-row-cadence">
                    <strong>{taskScheduleLabel(task)}</strong>
                    <small>{task.enabled ? `下次运行：${formatNextRun(task)}` : '已暂停'}</small>
                  </span>
                  <span className="task-row-last">
                    {lastRun ? (
                      <>
                        <strong className={lastRun.status === 'failed' ? 'text-danger' : ''}>
                          {lastRun.status === 'success' ? '上次成功' : '上次失败'}
                        </strong>
                        <small>
                          {formatRunTime(lastRun.at)}
                          {lastRun.error ? ` · ${lastRun.error}` : ''}
                        </small>
                      </>
                    ) : (
                      <small>还没有运行记录</small>
                    )}
                  </span>
                  <ChevronRight size={18} strokeWidth={1.8} className="row-chevron" aria-hidden="true" />
                </Link>
                <div className="task-row-switch">
                  <Switch
                    checked={task.enabled}
                    label={`${task.enabled ? '暂停' : '启用'}定时任务${task.name}`}
                    onChange={(next) => {
                      updateTask(task.id, { enabled: next })
                      notify(next ? `已启用「${task.name}」` : `已暂停「${task.name}」`)
                    }}
                  />
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title="还没有定时任务"
          description="让数字员工在固定的时间自动做一件事。"
          action={
            <Link to="/tasks/new" className="btn btn-primary">
              新建定时任务
            </Link>
          }
        />
      )}
    </div>
  )
}
