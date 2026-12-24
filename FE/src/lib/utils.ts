import type { ChatMessage, Employee, ScheduledTask, TaskRun } from '../types'

export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function newId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function initialOf(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  if (trimmed.startsWith('小') && trimmed.length > 1) return trimmed[1]
  return trimmed[0]
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function formatClock(iso: string): string {
  const date = new Date(iso)
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return `${date.getMonth() + 1}月${date.getDate()}日 ${formatClock(iso)}`
}

export function formatRelative(iso: string, now = new Date()): string {
  const date = new Date(iso)
  const diff = now.getTime() - date.getTime()
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  const dayDiff = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000,
  )
  if (dayDiff === 1) return '昨天'
  if (dayDiff < 7) return `${dayDiff} 天前`
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function formatRunTime(iso: string, now = new Date()): string {
  const date = new Date(iso)
  const dayDiff = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000,
  )
  let label: string
  if (dayDiff === 0) label = '今天'
  else if (dayDiff === 1) label = '昨天'
  else if (dayDiff > 1 && dayDiff < 7) label = WEEKDAYS[date.getDay()]
  else label = `${date.getMonth() + 1}月${date.getDate()}日`
  return `${label} ${formatClock(iso)}`
}

export function todayLabel(now = new Date()): string {
  return `${WEEKDAYS[now.getDay()]} · ${now.getMonth() + 1}月${now.getDate()}日`
}

function sortDays(days: number[]): number[] {
  return [...new Set(days)].sort((a, b) => {
    const order = (day: number) => (day === 0 ? 7 : day)
    return order(a) - order(b)
  })
}

export function taskScheduleLabel(task: Pick<ScheduledTask, 'days' | 'time'>): string {
  const days = sortDays(task.days)
  if (days.length === 7) return `每天 ${task.time}`
  if (days.length === 5 && [1, 2, 3, 4, 5].every((day) => days.includes(day))) {
    return `每个工作日 ${task.time}`
  }
  const names = days.map((day) => WEEKDAYS[day].replace('周', '')).join('、')
  return `每周${names} ${task.time}`
}

export function getNextRun(
  task: Pick<ScheduledTask, 'days' | 'time' | 'enabled'>,
  now = new Date(),
): Date | null {
  if (!task.enabled || task.days.length === 0) return null
  const [hours, minutes] = task.time.split(':').map(Number)
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      hours || 0,
      minutes || 0,
      0,
      0,
    )
    if (candidate.getTime() <= now.getTime()) continue
    if (task.days.includes(candidate.getDay())) return candidate
  }
  return null
}

export function formatNextRun(task: Pick<ScheduledTask, 'days' | 'time' | 'enabled'>, now = new Date()): string {
  const next = getNextRun(task, now)
  if (!next) return '已暂停'
  const dayDiff = Math.round(
    (startOfDay(next).getTime() - startOfDay(now).getTime()) / 86_400_000,
  )
  const prefix = dayDiff === 0 ? '今天' : dayDiff === 1 ? '明天' : WEEKDAYS[next.getDay()]
  return `${prefix} ${formatClock(next.toISOString())}`
}

export function taskRunTime(run: TaskRun, now = new Date()): string {
  if (run.status === 'failed' && run.error) {
    return `${formatRunTime(run.at, now)} · ${run.error}`
  }
  const duration = run.durationSec ? ` · ${run.durationSec} 秒` : ''
  return `${formatRunTime(run.at, now)} · ${run.status === 'success' ? '成功' : '失败'}${duration}`
}

export function employeeAvatarInitial(employee: Pick<Employee, 'name'>): string {
  return initialOf(employee.name)
}

export function messageText(message: ChatMessage): string {
  return message.parts
    .filter((part): part is Extract<(typeof message.parts)[number], { type: 'text' }> => part.type === 'text')
    .map((part) => part.text)
    .join('\n\n')
}

export function titleFromPrompt(prompt: string): string {
  const cleaned = prompt.replace(/\s+/g, ' ').trim()
  return cleaned.length > 22 ? `${cleaned.slice(0, 22)}…` : cleaned
}
