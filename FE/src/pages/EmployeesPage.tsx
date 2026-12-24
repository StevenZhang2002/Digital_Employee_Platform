import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Link2, Plus, Search } from 'lucide-react'
import { Avatar, EmptyState, PageHeader } from '../components/ui'
import { useAppStore } from '../store'
import type { EmployeeStatus } from '../types'
import { formatRelative } from '../lib/utils'

const statusLabel: Record<EmployeeStatus, string> = {
  active: '已启用',
  draft: '草稿',
  disabled: '已停用',
}

const statusClass: Record<EmployeeStatus, string> = {
  active: 'pill pill-success',
  draft: 'pill pill-neutral',
  disabled: 'pill pill-muted',
}

type Filter = 'all' | EmployeeStatus

export function EmployeesPage() {
  const { state } = useAppStore()
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [filter, setFilter] = useState<Filter>('all')

  const counts: Record<Filter, number> = {
    all: state.employees.length,
    active: state.employees.filter((employee) => employee.status === 'active').length,
    draft: state.employees.filter((employee) => employee.status === 'draft').length,
    disabled: state.employees.filter((employee) => employee.status === 'disabled').length,
  }

  const needle = deferredSearch.trim().toLowerCase()
  const filtered = state.employees.filter((employee) => {
    if (filter !== 'all' && employee.status !== filter) return false
    if (!needle) return true
    return `${employee.name} ${employee.role} ${employee.description}`
      .toLowerCase()
      .includes(needle)
  })

  const filterItems: { value: Filter; label: string }[] = [
    { value: 'all', label: '全部' },
    { value: 'active', label: '已启用' },
    { value: 'draft', label: '草稿' },
    { value: 'disabled', label: '已停用' },
  ]

  return (
    <div className="page employees-page">
      <PageHeader
        eyebrow={state.department?.name ?? ''}
        title="数字员工"
        description="给每位同事配置工作说明、知识和外部能力。"
        actions={
          <Link to="/employees/new" className="btn btn-primary">
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            新建数字员工
          </Link>
        }
      />

      {state.employees.length === 0 ? (
        <EmptyState
          icon={<Plus size={22} strokeWidth={1.7} aria-hidden="true" />}
          title="还没有数字员工"
          description="创建第一位数字员工，给它一个岗位、工作说明和能力。"
          action={
            <Link to="/employees/new" className="btn btn-primary">
              <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
              新建数字员工
            </Link>
          }
        />
      ) : (
        <>
      <div className="list-toolbar">
        <label className="search-field">
          <Search size={17} strokeWidth={1.8} aria-hidden="true" />
          <span className="sr-only">搜索数字员工</span>
          <input
            type="search"
            placeholder="搜索姓名、岗位或介绍"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="segmented" role="group" aria-label="按状态筛选数字员工">
          {filterItems.map((item) => (
            <button
              type="button"
              key={item.value}
              className={`segment${filter === item.value ? ' segment-active' : ''}`}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{counts[item.value]}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="employee-list">
          {filtered.map((employee) => (
            <article className="employee-row" key={employee.id}>
              <Link
                to={`/employees/${employee.id}`}
                className="employee-row-avatar"
                aria-label={`查看${employee.name}的配置`}
              >
                <Avatar name={employee.name} size="lg" />
              </Link>
              <div className="employee-row-main">
                <div className="employee-row-title">
                  <Link to={`/employees/${employee.id}`}>{employee.name}</Link>
                  <span className={statusClass[employee.status]}>{statusLabel[employee.status]}</span>
                </div>
                <div className="employee-row-role">
                  {employee.role} · <span>{employee.model}</span>
                </div>
                <p className="employee-row-desc">{employee.description}</p>
                <div className="employee-row-meta">
                  <span>
                    <BookOpen size={14} strokeWidth={1.8} aria-hidden="true" />
                    {employee.knowledgeIds.length} 个知识库
                  </span>
                  <span>
                    <Link2 size={14} strokeWidth={1.8} aria-hidden="true" />
                    {employee.connectorIds.length} 个连接器
                  </span>
                  <span>更新于 {formatRelative(employee.updatedAt)}</span>
                </div>
              </div>
              <div className="employee-row-actions">
                {employee.status === 'active' ? (
                  <Link to={`/chat?employee=${employee.id}`} className="btn btn-primary btn-sm">
                    开始对话
                  </Link>
                ) : null}
                <Link to={`/employees/${employee.id}`} className="btn btn-sm">
                  配置
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Search size={22} strokeWidth={1.6} aria-hidden="true" />}
          title="没有找到匹配的数字员工"
          description="试试换一个关键词，或清除筛选条件。"
          action={
            <button
              type="button"
              className="btn"
              onClick={() => {
                setSearch('')
                setFilter('all')
              }}
            >
              清除筛选
            </button>
          }
        />
      )}
        </>
      )}
    </div>
  )
}
