import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarClock, ChevronRight, Play } from 'lucide-react'
import { EmptyState, Switch } from '../components/ui'
import { useToast } from '../components/Toast'
import { useAppStore } from '../store'
import type { ScheduledTask } from '../types'
import {
  formatNextRun,
  formatRunTime,
  newId,
  taskScheduleLabel,
} from '../lib/utils'

type TaskDraft = Omit<ScheduledTask, 'id' | 'runs' | 'departmentId'>

const DAYS = [
  { value: 1, label: '一' },
  { value: 2, label: '二' },
  { value: 3, label: '三' },
  { value: 4, label: '四' },
  { value: 5, label: '五' },
  { value: 6, label: '六' },
  { value: 0, label: '日' },
]

const TIMEZONES = ['Asia/Shanghai', 'UTC', 'Asia/Tokyo']

export function TaskEditorPage({ mode }: { mode: 'new' | 'edit' }) {
  const { taskId } = useParams<{ taskId: string }>()
  const [searchParams] = useSearchParams()
  const { state, addTask, updateTask, addTaskRun } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const isNew = mode === 'new'
  const task = isNew ? undefined : state.tasks.find((item) => item.id === taskId)
  const activeEmployees = state.employees.filter((employee) => employee.status === 'active')
  const initialEmployee =
    searchParams.get('employee') && state.employees.some((employee) => employee.id === searchParams.get('employee'))
      ? (searchParams.get('employee') as string)
      : activeEmployees[0]?.id ?? state.employees[0]?.id ?? ''

  const [draft, setDraft] = useState<TaskDraft>(() =>
    task
      ? {
          name: task.name,
          employeeId: task.employeeId,
          prompt: task.prompt,
          days: task.days,
          time: task.time,
          timezone: task.timezone,
          enabled: task.enabled,
        }
      : {
          name: '',
          employeeId: initialEmployee,
          prompt: '',
          days: [1, 2, 3, 4, 5],
          time: '09:00',
          timezone: 'Asia/Shanghai',
          enabled: true,
        },
  )
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (task) {
      setDraft({
        name: task.name,
        employeeId: task.employeeId,
        prompt: task.prompt,
        days: task.days,
        time: task.time,
        timezone: task.timezone,
        enabled: task.enabled,
      })
    } else if (!isNew) {
      return
    } else {
      setDraft({
        name: '',
        employeeId: initialEmployee,
        prompt: '',
        days: [1, 2, 3, 4, 5],
        time: '09:00',
        timezone: 'Asia/Shanghai',
        enabled: true,
      })
    }
    setError('')
    setRunning(false)
    // Re-initialize only when the route changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, isNew])

  if (!isNew && !task) {
    return (
      <div className="page">
        <EmptyState
          title="没有找到这个定时任务"
          description="它可能已经被移除，或者链接有误。"
          action={
            <Link to="/tasks" className="btn btn-primary">
              返回定时任务
            </Link>
          }
        />
      </div>
    )
  }

  if (activeEmployees.length === 0) {
    return (
      <div className="page">
        <EmptyState
          title="先启用一位数字员工"
          description="定时任务需要有执行者。"
          action={
            <Link to="/employees" className="btn btn-primary">
              查看数字员工
            </Link>
          }
        />
      </div>
    )
  }

  const updateDraft = <K extends keyof TaskDraft>(field: K, value: TaskDraft[K]) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  const toggleDay = (day: number) => {
    setDraft((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((value) => value !== day)
        : [...prev.days, day],
    }))
  }

  const validate = (): boolean => {
    if (!draft.name.trim()) {
      setError('请填写任务名称。')
      nameRef.current?.focus()
      return false
    }
    if (!draft.employeeId) {
      setError('请选择执行员工。')
      return false
    }
    if (!draft.prompt.trim()) {
      setError('请写清楚要执行的内容。')
      return false
    }
    if (draft.days.length === 0) {
      setError('至少选择一天运行。')
      return false
    }
    setError('')
    return true
  }

  const handleSave = () => {
    if (!validate()) return
    const payload: TaskDraft = {
      ...draft,
      name: draft.name.trim(),
      prompt: draft.prompt.trim(),
    }
    if (isNew) {
      const created = addTask(payload)
      navigate(`/tasks/${created.id}`, { replace: true })
      notify('定时任务已创建')
    } else if (task) {
      updateTask(task.id, payload)
      notify('已保存定时任务')
    }
  }

  const handleRunOnce = () => {
    if (!task || running) return
    setRunning(true)
    window.setTimeout(() => {
      addTaskRun(task.id, {
        id: newId('run'),
        at: new Date().toISOString(),
        status: 'success',
        durationSec: 36,
      })
      setRunning(false)
      notify('已完成一次试运行')
    }, 800)
  }

  const employeeById = new Map(state.employees.map((employee) => [employee.id, employee]))
  const taskRuns = task?.runs ?? []

  return (
    <div className="page task-editor-page">
      <header className="task-editor-head">
        <div>
          <div className="eyebrow">
            <Link to="/tasks">定时任务</Link> / {isNew ? '新建' : draft.name || '未命名'}
          </div>
          <div className="task-title-line">
            <h1>{isNew ? '新建定时任务' : draft.name || '未命名任务'}</h1>
            {!isNew ? (
              <span className={`pill ${draft.enabled ? 'pill-success' : 'pill-muted'}`}>
                {draft.enabled ? '已启用' : '已暂停'}
              </span>
            ) : null}
          </div>
        </div>
        <div className="page-actions">
          <Switch
            checked={draft.enabled}
            label={draft.enabled ? '暂停这个定时任务' : '启用这个定时任务'}
            onChange={(next) => updateDraft('enabled', next)}
          />
          {!isNew ? (
            <button type="button" className="btn" onClick={handleRunOnce} disabled={running}>
              <Play size={14} strokeWidth={1.8} aria-hidden="true" />
              {running ? '运行中…' : '试运行一次'}
            </button>
          ) : null}
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            保存
          </button>
        </div>
      </header>

      <div className="task-editor-layout">
        <section className="form-card task-form-card">
          <label className="field">
            <span>任务名称</span>
            <input
              ref={nameRef}
              value={draft.name}
              onChange={(event) => updateDraft('name', event.target.value)}
              placeholder="例如：招聘日报"
            />
          </label>
          <label className="field">
            <span>执行员工</span>
            <select
              value={draft.employeeId}
              onChange={(event) => updateDraft('employeeId', event.target.value)}
            >
              {state.employees.map((employee) => (
                <option value={employee.id} key={employee.id} disabled={employee.status !== 'active'}>
                  {employee.name} · {employee.role}
                  {employee.status !== 'active' ? '（不可用）' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>任务说明</span>
            <textarea
              rows={5}
              value={draft.prompt}
              onChange={(event) => updateDraft('prompt', event.target.value)}
              placeholder="写清楚它要在每次运行时完成什么。"
            />
          </label>

          <div className="schedule-fields">
            <div className="field">
              <span>什么时候运行</span>
              <div className="day-picker" role="group" aria-label="选择每周运行的日期">
                {DAYS.map((day) => (
                  <button
                    type="button"
                    key={day.value}
                    className={`day-button${draft.days.includes(day.value) ? ' day-button-active' : ''}`}
                    aria-pressed={draft.days.includes(day.value)}
                    aria-label={`周${day.label}`}
                    onClick={() => toggleDay(day.value)}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span>时间</span>
              <input
                type="time"
                value={draft.time}
                onChange={(event) => updateDraft('time', event.target.value)}
              />
            </label>
            <label className="field">
              <span>时区</span>
              <select
                value={draft.timezone}
                onChange={(event) => updateDraft('timezone', event.target.value)}
              >
                {TIMEZONES.map((timezone) => (
                  <option value={timezone} key={timezone}>
                    {timezone}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="schedule-preview">
            <CalendarClock size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>
              {taskScheduleLabel(draft)} · 下次运行：<strong>{formatNextRun(draft)}</strong>
            </span>
          </div>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </section>

        <aside className="task-side">
          {isNew ? (
            <section className="side-card task-help">
              <div className="eyebrow">关于定时任务</div>
              <h2>保存后再试运行</h2>
              <p>每次运行都会以这位数字员工的身份执行，并生成一份可以回看的会话。</p>
              <ul>
                <li>先保存，再点“试运行一次”检查输出。</li>
                <li>暂停任务后，已有的运行记录仍然保留。</li>
                <li>失败会出现在工作台的“需要你处理”里。</li>
              </ul>
            </section>
          ) : (
            <section className="side-card task-history">
              <div className="task-history-head">
                <div>
                  <div className="eyebrow">运行记录</div>
                  <h2>最近运行</h2>
                </div>
                <span className="panel-hint">{taskRuns.length} 次</span>
              </div>
              {taskRuns.length > 0 ? (
                <div className="run-list">
                  {taskRuns.map((run) => {
                    const runEmployee = employeeById.get(draft.employeeId)
                    return (
                      <div className="run-row" key={run.id}>
                        <span className={`run-dot run-dot-${run.status}`} aria-hidden="true" />
                        <div className="run-row-copy">
                          <strong>{formatRunTime(run.at)}</strong>
                          <small>
                            {run.status === 'success'
                              ? `成功${run.durationSec ? ` · ${run.durationSec} 秒` : ''}`
                              : run.error || '运行失败'}
                          </small>
                        </div>
                        {run.sessionId ? (
                          <Link to={`/chat/${run.sessionId}`} className="run-link">
                            查看会话
                            <ChevronRight size={13} aria-hidden="true" />
                          </Link>
                        ) : runEmployee && run.status === 'success' ? (
                          <span className="run-no-session">未关联</span>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="quiet-empty">保存后，点“试运行一次”生成第一条记录。</p>
              )}
              <p className="task-history-note">每次运行都会生成一份可回看的会话。</p>
            </section>
          )}
        </aside>
      </div>

      <div className="page-bottom-link">
        <Link to="/tasks" className="inline-link">
          <ArrowLeft size={14} aria-hidden="true" />
          返回定时任务
        </Link>
      </div>
    </div>
  )
}
