import { useCallback, useDeferredValue, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight, Plus, Search } from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { EmptyState, PageHeader } from '../components/ui'
import { useAppStore } from '../store'
import { formatRelative } from '../lib/utils'

export function KnowledgePage() {
  const { state, addKnowledgeBase } = useAppStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const closeCreate = useCallback(() => {
    setCreateOpen(false)
    setError('')
  }, [])

  const needle = deferredSearch.trim().toLowerCase()
  const filtered = state.knowledgeBases.filter((knowledgeBase) =>
    !needle
      ? true
      : `${knowledgeBase.name} ${knowledgeBase.description}`.toLowerCase().includes(needle),
  )

  const openCreate = () => {
    setName('')
    setDescription('')
    setError('')
    setCreateOpen(true)
  }

  const handleCreate = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('请填写知识库名称。')
      return
    }
    const created = addKnowledgeBase(name, description)
    setCreateOpen(false)
    notify('知识库已创建')
    navigate(`/knowledge/${created.id}`)
  }

  return (
    <div className="page knowledge-page">
      <PageHeader
        eyebrow={state.department?.name ?? ''}
        title="知识库"
        description="把资料整理好，再交给数字员工。先测试检索，再绑定到具体同事。"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            新建知识库
          </button>
        }
      />

      {state.knowledgeBases.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} strokeWidth={1.7} aria-hidden="true" />}
          title="还没有知识库"
          description="上传岗位说明、流程或制度文件，数字员工回答时就有据可查。"
          action={
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
              新建知识库
            </button>
          }
        />
      ) : (
        <>
      <div className="list-toolbar">
        <label className="search-field">
          <Search size={17} strokeWidth={1.8} aria-hidden="true" />
          <span className="sr-only">搜索知识库</span>
          <input
            type="search"
            placeholder="搜索知识库"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <span className="toolbar-hint">
          {state.knowledgeBases.length} 个知识库
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="knowledge-grid">
          {filtered.map((knowledgeBase) => {
            const employees = state.employees.filter((employee) =>
              employee.knowledgeIds.includes(knowledgeBase.id),
            )
            const chunks = knowledgeBase.documents.reduce(
              (total, doc) => total + (doc.chunks ?? 0),
              0,
            )
            const processing = knowledgeBase.documents.filter(
              (doc) => doc.status === 'processing',
            ).length
            const failed = knowledgeBase.documents.filter((doc) => doc.status === 'failed').length
            return (
              <Link
                to={`/knowledge/${knowledgeBase.id}`}
                className="knowledge-card"
                key={knowledgeBase.id}
              >
                <div className="knowledge-card-top">
                  <span className="knowledge-icon">
                    <BookOpen size={19} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <ChevronRight size={17} strokeWidth={1.8} className="row-chevron" aria-hidden="true" />
                </div>
                <h2>{knowledgeBase.name}</h2>
                <p>{knowledgeBase.description}</p>
                <div className="knowledge-card-stats">
                  <span>{knowledgeBase.documents.length} 份文档</span>
                  <span>{chunks} 个片段</span>
                  <span>{employees.length} 位员工在用</span>
                </div>
                <div className="knowledge-card-foot">
                  <span>更新于 {formatRelative(knowledgeBase.updatedAt)}</span>
                  {failed > 0 ? (
                    <span className="pill pill-warning">{failed} 份解析失败</span>
                  ) : processing > 0 ? (
                    <span className="pill pill-neutral">{processing} 份处理中</span>
                  ) : (
                    <span className="pill pill-success">已就绪</span>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Search size={22} strokeWidth={1.6} aria-hidden="true" />}
          title="没有找到匹配的知识库"
          description="换一个关键词，或新建一个知识库。"
          action={
            <button type="button" className="btn" onClick={() => setSearch('')}>
              清除搜索
            </button>
          }
        />
      )}
        </>
      )}

      <Modal
        open={createOpen}
        title="新建知识库"
        description="先给它一个名字，文档可以创建后再上传。"
        onClose={closeCreate}
        footer={
          <>
            <button type="button" className="btn" onClick={closeCreate}>
              取消
            </button>
            <button type="submit" form="create-kb-form" className="btn btn-primary">
              创建知识库
            </button>
          </>
        }
      >
        <form id="create-kb-form" onSubmit={handleCreate}>
          <label className="field">
            <span>名称</span>
            <input
              data-autofocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：招聘知识库"
              aria-invalid={Boolean(error)}
            />
          </label>
          <label className="field">
            <span>描述</span>
            <textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="这个知识库里放什么资料？"
            />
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
