import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  FileText,
  RotateCcw,
  Search,
  Upload,
  Users,
} from 'lucide-react'
import { useToast } from '../components/Toast'
import { Avatar, EmptyState, Switch } from '../components/ui'
import { useAppStore } from '../store'
import type { DocumentStatus, KnowledgeDoc } from '../types'
import { formatRelative } from '../lib/utils'

type KbTab = 'documents' | 'employees' | 'settings'

interface RetrievalHit {
  id: string
  title: string
  source: string
  excerpt: string
  score: number
}

function fileTypeFor(name: string): KnowledgeDoc['fileType'] | null {
  const extension = name.split('.').pop()?.toLowerCase()
  if (extension === 'pdf') return 'PDF'
  if (extension === 'md' || extension === 'markdown') return 'Markdown'
  if (extension === 'docx') return 'DOCX'
  if (extension === 'txt') return 'TXT'
  return null
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function docStatusLabel(status: DocumentStatus): string {
  if (status === 'ready') return '已就绪'
  if (status === 'processing') return '处理中'
  return '解析失败'
}

export function KnowledgeDetailPage() {
  const { knowledgeId } = useParams<{ knowledgeId: string }>()
  const { state, addKnowledgeDoc, updateKnowledgeDoc, updateEmployee, updateKnowledgeBase } =
    useAppStore()
  const notify = useToast()
  const knowledgeBase = state.knowledgeBases.find((item) => item.id === knowledgeId)

  const [tab, setTab] = useState<KbTab>('documents')
  const [testQuery, setTestQuery] = useState('试用期可以休年假吗？')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [settingsError, setSettingsError] = useState('')
  const uploadInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setTab('documents')
    setSettingsError('')
    if (knowledgeBase) {
      setName(knowledgeBase.name)
      setDescription(knowledgeBase.description)
    }
    // Only re-initialize the local settings when the route changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [knowledgeId])

  const retrievalHits = useMemo<RetrievalHit[]>(() => {
    if (!knowledgeBase || !testQuery.trim()) return []
    const query = testQuery.trim().toLowerCase()
    if (knowledgeBase.id === 'kb-recruit') {
      if (/(年假|试用期|假期)/.test(query)) {
        return [
          {
            id: 'hit-handbook-42',
            title: '员工手册 · §4.2',
            source: '员工手册_2026.pdf',
            excerpt: '“试用期员工入职满一年后，可按国家规定享受年休假……”',
            score: 0.86,
          },
          {
            id: 'hit-benefits',
            title: '福利制度 · 年假',
            source: '福利制度.docx',
            excerpt: '“年休假天数按累计工作年限确定，试用期不单独计算……”',
            score: 0.72,
          },
        ]
      }
      if (/(java|后端|岗位|jd)/.test(query)) {
        return [
          {
            id: 'hit-java-jd',
            title: 'Java 岗位说明 · 任职要求',
            source: 'Java 岗位说明.md',
            excerpt: '“3 年以上后端开发经验，熟悉微服务、消息队列与 MySQL……”',
            score: 0.91,
          },
          {
            id: 'hit-java-eval',
            title: '面试评估表 · §3.1',
            source: '面试评估表.pdf',
            excerpt: '“技术深度、项目复杂度与沟通协作，是面试评估的三个主要维度。”',
            score: 0.77,
          },
        ]
      }
    }

    if (knowledgeBase.id === 'kb-comp' && /(社保|公积金|薪酬|工资|个税)/.test(query)) {
      return [
        {
          id: 'hit-comp',
          title: '薪酬管理制度 · §3',
          source: '薪酬管理制度.pdf',
          excerpt: '“社保缴费基数按员工上年度月平均工资核定，每年 7 月调整……”',
          score: 0.88,
        },
      ]
    }

    return knowledgeBase.documents
      .filter((doc) => doc.status === 'ready')
      .slice(0, 2)
      .map((doc, index) => ({
        id: `hit-${doc.id}`,
        title: doc.name,
        source: doc.fileType,
        excerpt: `已从该文档中找到与「${testQuery.trim()}」相关的片段。`,
        score: 0.8 - index * 0.09,
      }))
  }, [knowledgeBase, testQuery])

  if (!knowledgeBase) {
    return (
      <div className="page">
        <EmptyState
          title="没有找到这个知识库"
          description="它可能已经被移除，或者链接有误。"
          action={
            <Link to="/knowledge" className="btn btn-primary">
              返回知识库
            </Link>
          }
        />
      </div>
    )
  }

  const linkedEmployees = state.employees.filter((employee) =>
    employee.knowledgeIds.includes(knowledgeBase.id),
  )

  const processingCount = knowledgeBase.documents.filter(
    (doc) => doc.status === 'processing',
  ).length
  const failedCount = knowledgeBase.documents.filter((doc) => doc.status === 'failed').length
  const readyCount = knowledgeBase.documents.filter((doc) => doc.status === 'ready').length
  const chunks = knowledgeBase.documents.reduce((total, doc) => total + (doc.chunks ?? 0), 0)
  const ready = knowledgeBase.documents.length > 0 && processingCount === 0 && failedCount === 0

  const simulateProcessing = (docId: string, fileSize: number) => {
    window.setTimeout(() => {
      updateKnowledgeDoc(knowledgeBase.id, docId, { progress: 48 })
    }, 500)
    window.setTimeout(() => {
      updateKnowledgeDoc(knowledgeBase.id, docId, {
        status: 'ready',
        progress: undefined,
        error: undefined,
        chunks: Math.max(6, Math.round(fileSize / 4096)),
      })
    }, 1800)
  }

  const handleFiles = (files: FileList | File[]) => {
    const accepted = Array.from(files)
    const supported = accepted.filter((file) => fileTypeFor(file.name) !== null)
    const rejected = accepted.filter((file) => fileTypeFor(file.name) === null)

    supported.forEach((file) => {
      const fileType = fileTypeFor(file.name)
      if (!fileType) return
      const doc = addKnowledgeDoc(knowledgeBase.id, {
        name: file.name,
        fileType,
        size: formatSize(file.size),
      })
      simulateProcessing(doc.id, file.size)
    })

    if (supported.length > 0) {
      notify(`已开始处理 ${supported.length} 份文档`)
    }
    if (rejected.length > 0) {
      notify(`已忽略 ${rejected.length} 个不支持的文件，支持 PDF / DOCX / MD / TXT`)
    }
  }

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) handleFiles(event.target.files)
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    if (event.dataTransfer.files.length > 0) handleFiles(event.dataTransfer.files)
  }

  const retryDocument = (doc: KnowledgeDoc) => {
    updateKnowledgeDoc(knowledgeBase.id, doc.id, {
      status: 'processing',
      progress: 0,
      error: undefined,
    })
    simulateProcessing(doc.id, 60_000)
    notify('已重新开始解析')
  }

  const handleSaveSettings = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setSettingsError('知识库名称不能为空。')
      return
    }
    updateKnowledgeBase(knowledgeBase.id, {
      name: name.trim(),
      description: description.trim(),
    })
    setSettingsError('')
    notify('已保存知识库设置')
  }

  const tabs: { id: KbTab; label: string }[] = [
    { id: 'documents', label: '文档' },
    { id: 'employees', label: '绑定数字员工' },
    { id: 'settings', label: '设置' },
  ]

  return (
    <div className="page knowledge-detail-page">
      <header className="kb-detail-head">
        <div>
          <div className="eyebrow">
            <Link to="/knowledge">知识库</Link>
          </div>
          <div className="kb-title-line">
            <h1>{knowledgeBase.name}</h1>
            {ready ? (
              <span className="pill pill-success">已就绪</span>
            ) : failedCount > 0 ? (
              <span className="pill pill-warning">{failedCount} 份解析失败</span>
            ) : processingCount > 0 ? (
              <span className="pill pill-neutral">{processingCount} 份处理中</span>
            ) : (
              <span className="pill pill-neutral">暂无文档</span>
            )}
          </div>
          <p className="page-description">{knowledgeBase.description}</p>
          <div className="kb-stats-line">
            <span>
              <strong>{knowledgeBase.documents.length}</strong> 份文档
            </span>
            <span>
              <strong>{chunks}</strong> 个片段
            </span>
            <span>
              <strong>{linkedEmployees.length}</strong> 位数字员工在用
            </span>
          </div>
        </div>
        <div className="page-actions">
          <input
            ref={uploadInputRef}
            id="knowledge-upload"
            type="file"
            accept=".pdf,.docx,.md,.markdown,.txt"
            multiple
            className="sr-only"
            aria-label="上传知识库文档"
            onChange={handleFileInput}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => uploadInputRef.current?.click()}
          >
            <Upload size={15} strokeWidth={1.8} aria-hidden="true" />
            上传文档
          </button>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="知识库配置">
        {tabs.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab${tab === item.id ? ' tab-active' : ''}`}
            key={item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.id === 'employees' ? <span className="tab-count">{linkedEmployees.length}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'documents' ? (
        <div className="kb-layout">
          <section className="kb-documents" aria-label="文档列表">
            <label
              className="dropzone"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <Upload size={21} strokeWidth={1.6} aria-hidden="true" />
              <strong>把文件拖到这里，或选择文件</strong>
              <span>支持 PDF / DOCX / MD / TXT，单个文件不超过 20 MB</span>
              <input
                type="file"
                accept=".pdf,.docx,.md,.markdown,.txt"
                multiple
                className="sr-only"
                onChange={handleFileInput}
                tabIndex={-1}
              />
            </label>

            {knowledgeBase.documents.length > 0 ? (
              <div className="doc-table">
                <div className="doc-table-head">
                  <span>文档</span>
                  <span>状态</span>
                  <span>片段</span>
                </div>
                {knowledgeBase.documents.map((doc) => (
                  <div className="doc-table-row" key={doc.id}>
                    <div className="doc-file">
                      <span className="doc-file-icon">
                        <FileText size={17} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      <span>
                        <strong>{doc.name}</strong>
                        <small>
                          {doc.fileType} · {doc.size} · {formatRelative(doc.updatedAt)}
                        </small>
                        {doc.status === 'failed' && doc.error ? (
                          <small className="doc-error">{doc.error}</small>
                        ) : null}
                      </span>
                    </div>
                    <div>
                      <span className={`doc-status doc-status-${doc.status}`}>
                        {doc.status === 'processing' && doc.progress !== undefined
                          ? `${docStatusLabel(doc.status)} ${doc.progress}%`
                          : docStatusLabel(doc.status)}
                      </span>
                      {doc.status === 'processing' ? (
                        <div className="doc-progress" aria-hidden="true">
                          <span style={{ width: `${doc.progress ?? 0}%` }} />
                        </div>
                      ) : null}
                      {doc.status === 'failed' ? (
                        <button
                          type="button"
                          className="doc-retry"
                          onClick={() => retryDocument(doc)}
                        >
                          <RotateCcw size={12} strokeWidth={1.8} aria-hidden="true" />
                          重试
                        </button>
                      ) : null}
                    </div>
                    <span className="doc-chunks">{doc.chunks ?? '—'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="kb-empty">
                <BookOpen size={24} strokeWidth={1.6} aria-hidden="true" />
                <h2>还没有文档</h2>
                <p>上传第一份资料，等它处理完就能开始测试检索。</p>
              </div>
            )}
          </section>

          <aside className="retrieval-panel" aria-label="试检索">
            <div className="retrieval-head">
              <div>
                <div className="eyebrow">检索预览</div>
                <h2>试检索</h2>
              </div>
              <span className="pill pill-neutral">{readyCount} 份可用</span>
            </div>
            <p className="retrieval-note">输入一个真实问题，看看会命中哪些原文片段。</p>
            <form
              className="retrieval-form"
              onSubmit={(event) => {
                event.preventDefault()
              }}
            >
              <label className="sr-only" htmlFor="retrieval-query">
                检索测试问题
              </label>
              <input
                id="retrieval-query"
                value={testQuery}
                onChange={(event) => setTestQuery(event.target.value)}
                placeholder="例如：试用期可以休年假吗？"
              />
              <button type="submit" className="retrieval-search" aria-label="检索">
                <Search size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </form>
            <div className="retrieval-results">
              {retrievalHits.length > 0 ? (
                retrievalHits.map((hit) => (
                  <article className="retrieval-hit" key={hit.id}>
                    <strong>{hit.title}</strong>
                    <p>{hit.excerpt}</p>
                    <small>
                      相关度 {hit.score.toFixed(2)} · 来自 {hit.source}
                    </small>
                  </article>
                ))
              ) : (
                <p className="retrieval-empty">输入问题后，这里会显示命中的原文片段。</p>
              )}
            </div>
            <p className="retrieval-foot">显示命中的原文片段和来源，不只给一个分数。</p>
          </aside>
        </div>
      ) : null}

      {tab === 'employees' ? (
        <section className="bind-layout">
          <div className="bind-intro">
            <div className="eyebrow">使用这个知识库的同事</div>
            <h2>绑定数字员工</h2>
            <p>绑定后，数字员工在回答前可以检索这里的资料。取消绑定不会删除它的其他知识库。</p>
          </div>
          <div className="binding-list">
            {state.employees.map((employee) => {
              const bound = employee.knowledgeIds.includes(knowledgeBase.id)
              return (
                <div className="binding-row" key={employee.id}>
                  <Avatar name={employee.name} />
                  <div className="binding-copy">
                    <strong>{employee.name}</strong>
                    <small>{employee.role}</small>
                  </div>
                  <span className={`pill ${employee.status === 'active' ? 'pill-success' : 'pill-neutral'}`}>
                    {employee.status === 'active' ? '已启用' : '草稿'}
                  </span>
                  <Switch
                    checked={bound}
                    label={`${employee.name} ${bound ? '取消绑定' : '绑定'}知识库`}
                    onChange={(next) => {
                      updateEmployee(employee.id, {
                        knowledgeIds: next
                          ? [...employee.knowledgeIds, knowledgeBase.id]
                          : employee.knowledgeIds.filter((id) => id !== knowledgeBase.id),
                      })
                      notify(next ? `已绑定到${employee.name}` : `已取消${employee.name}的绑定`)
                    }}
                  />
                </div>
              )
            })}
          </div>
        </section>
      ) : null}

      {tab === 'settings' ? (
        <section className="settings-panel">
          <div className="settings-panel-head">
            <div className="eyebrow">基础设置</div>
            <h2>知识库设置</h2>
            <p>名称和说明会显示在知识库列表和数字员工配置页。</p>
          </div>
          <form className="form-card settings-form" onSubmit={handleSaveSettings}>
            <label className="field">
              <span>名称</span>
              <input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="field">
              <span>描述</span>
              <textarea
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            {settingsError ? (
              <p className="form-error" role="alert">
                {settingsError}
              </p>
            ) : null}
            <div>
              <button type="submit" className="btn btn-primary">
                保存设置
              </button>
            </div>
          </form>
          <div className="settings-panel-meta">
            <Users size={15} strokeWidth={1.8} aria-hidden="true" />
            {linkedEmployees.length} 位数字员工正在使用
          </div>
        </section>
      ) : null}

      <div className="page-bottom-link">
        <Link to="/knowledge" className="inline-link">
          <ArrowLeft size={14} aria-hidden="true" />
          返回知识库
        </Link>
      </div>
    </div>
  )
}
