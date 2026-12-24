import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Copy,
  FileText,
  Link2,
  PanelLeft,
  PanelRight,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { Avatar, EmptyState } from '../components/ui'
import { createAssistantReply, createUserMessage } from '../lib/replies'
import {
  formatRelative,
  messageText,
  titleFromPrompt,
} from '../lib/utils'
import { useAppStore } from '../store'
import type { ChatMessage, ChatSession, MessagePart } from '../types'

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function partElement(
  message: ChatMessage,
  part: MessagePart,
  index: number,
  onApproval: (messageId: string, partId: string, status: 'approved' | 'rejected') => void,
) {
  if (part.type === 'text') {
    return (
      <div className="message-text" key={`${message.id}-text-${index}`}>
        {part.text}
      </div>
    )
  }

  if (part.type === 'reasoning') {
    return (
      <details className="reasoning-block" key={`${message.id}-reasoning-${index}`}>
        <summary>
          <span>思考过程</span>
          <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
        </summary>
        <p>{part.text}</p>
      </details>
    )
  }

  if (part.type === 'tool') {
    return (
      <details className="tool-card" key={`${message.id}-${part.id}`}>
        <summary>
          <span className="tool-card-icon">
            <Wrench size={14} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="tool-card-body">
            <small>{part.name}</small>
            <strong>{part.label}</strong>
          </span>
          {part.status === 'done' ? (
            <CheckCircle2 size={16} strokeWidth={1.8} aria-label="已完成" />
          ) : part.status === 'error' ? (
            <CircleAlert size={16} strokeWidth={1.8} aria-label="失败" />
          ) : null}
          <ChevronDown size={15} strokeWidth={1.8} className="tool-chevron" aria-hidden="true" />
        </summary>
        {part.detail ? <p className="tool-card-detail">{part.detail}</p> : null}
      </details>
    )
  }

  if (part.type === 'sources') {
    return (
      <div className="sources-block" key={`${message.id}-sources-${index}`}>
        <div className="sources-label">
          <FileText size={14} strokeWidth={1.8} aria-hidden="true" />
          引用来源
        </div>
        <div className="source-list">
          {part.items.map((source) => (
            <div className="source-chip" key={`${source.title}-${source.meta}`} title={source.excerpt}>
              <strong>{source.title}</strong>
              <span>{source.meta}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (part.type === 'approval') {
    const pending = part.status === 'pending'
    return (
      <div
        className={`approval-card${pending ? '' : ' approval-card-resolved'}`}
        key={`${message.id}-${part.id}`}
      >
        <div className="approval-icon">
          {part.status === 'approved' ? (
            <Check size={18} strokeWidth={2} aria-hidden="true" />
          ) : (
            <ShieldAlert size={18} strokeWidth={1.8} aria-hidden="true" />
          )}
        </div>
        <div className="approval-copy">
          <small>{pending ? '需要你确认' : part.status === 'approved' ? '已允许执行' : '已取消'}</small>
          <strong>{part.title}</strong>
          <p>{part.description}</p>
        </div>
        {pending ? (
          <div className="approval-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onApproval(message.id, part.id, 'approved')}
            >
              {part.actionLabel ?? '允许执行'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onApproval(message.id, part.id, 'rejected')}
            >
              取消
            </button>
          </div>
        ) : part.status === 'approved' ? (
          <span className="approval-result">已模拟执行完成</span>
        ) : null}
      </div>
    )
  }

  return null
}

export function ChatPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const notify = useToast()
  const {
    state,
    createSession,
    appendMessage,
    replaceMessages,
    setApprovalStatus,
  } = useAppStore()

  const session = sessionId ? state.sessions.find((item) => item.id === sessionId) : undefined
  const requestedEmployeeId = searchParams.get('employee')
  const firstActiveEmployee = state.employees.find((employee) => employee.status === 'active')
  const newChatEmployee =
    state.employees.find((employee) => employee.id === requestedEmployeeId) ?? firstActiveEmployee
  const employee = session
    ? state.employees.find((item) => item.id === session.employeeId)
    : newChatEmployee

  const employeeById = useMemo(
    () => new Map(state.employees.map((item) => [item.id, item])),
    [state.employees],
  )

  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [attachedFile, setAttachedFile] = useState<string | null>(null)
  const [contextOpen, setContextOpen] = useState(false)
  const [sessionsOpen, setSessionsOpen] = useState(false)
  const [employeePickerOpen, setEmployeePickerOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const closeEmployeePicker = useCallback(() => setEmployeePickerOpen(false), [])

  const messages = session?.messages ?? []
  const messageCount = messages.length

  const sortedSessions = useMemo(
    () =>
      [...state.sessions].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [state.sessions],
  )

  const filteredSessions = useMemo(() => {
    const needle = deferredSearch.trim().toLowerCase()
    if (!needle) return sortedSessions
    return sortedSessions.filter((item) => item.title.toLowerCase().includes(needle))
  }, [deferredSearch, sortedSessions])

  const todaySessions = filteredSessions.filter((item) => sameDay(new Date(item.updatedAt), new Date()))
  const earlierSessions = filteredSessions.filter((item) => !todaySessions.includes(item))

  const knowledgeNames = employee
    ? employee.knowledgeIds
        .map((id) => state.knowledgeBases.find((knowledgeBase) => knowledgeBase.id === id)?.name)
        .filter((name): name is string => Boolean(name))
    : []

  const connectorNames = employee
    ? employee.connectorIds
        .map((id) => state.connectors.find((connector) => connector.id === id)?.name)
        .filter((name): name is string => Boolean(name))
    : []

  const usedTools = useMemo(() => {
    const counts = new Map<string, number>()
    messages.forEach((message) => {
      message.parts.forEach((part) => {
        if (part.type === 'tool') counts.set(part.name, (counts.get(part.name) ?? 0) + 1)
      })
    })
    return [...counts.entries()]
  }, [messages])

  useEffect(() => {
    setInput('')
    setAttachedFile(null)
    setContextOpen(false)
    setSessionsOpen(false)
  }, [sessionId])

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 176)}px`
    }
  }, [input])

  useEffect(() => {
    if (!sessionId) return
    const scrollContainer = chatScrollRef.current
    if (scrollContainer) scrollContainer.scrollTop = scrollContainer.scrollHeight
  }, [sessionId, messageCount])

  if (sessionId && !session) {
    return (
      <div className="page">
        <EmptyState
          title="找不到这段会话"
          description="它可能已经被移除，或者链接有误。"
          action={
            <Link to="/chat" className="btn btn-primary">
              新建对话
            </Link>
          }
        />
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="page">
        <EmptyState
          title="还没有可聊天的数字员工"
          description="先创建并启用一位数字员工。"
          action={
            <Link to="/employees/new" className="btn btn-primary">
              新建数字员工
            </Link>
          }
        />
      </div>
    )
  }

  const activeEmployees = state.employees.filter((item) => item.status === 'active')
  const suggestions =
    employee.prompts.length > 0
      ? employee.prompts.slice(0, 3)
      : ['帮我梳理今天的工作', '总结最近的文件', '起草一封邮件']
  const isContextReady = knowledgeNames.length > 0 || connectorNames.length > 0

  const send = (rawText: string, attachedName = attachedFile) => {
    const trimmed = rawText.trim()
    if (!trimmed) return
    const outgoing = attachedName ? `${trimmed}\n\n附件：${attachedName}` : trimmed
    const reply = createAssistantReply(trimmed, employee, knowledgeNames)
    const userMessage = createUserMessage(outgoing)

    if (!session) {
      const newSessionId = createSession(employee.id, titleFromPrompt(trimmed))
      appendMessage(newSessionId, userMessage)
      appendMessage(newSessionId, reply)
      setInput('')
      setAttachedFile(null)
      navigate(`/chat/${newSessionId}`, { replace: true })
    } else {
      appendMessage(session.id, userMessage)
      appendMessage(session.id, reply)
      setInput('')
      setAttachedFile(null)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    send(input)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.nativeEvent.isComposing &&
      event.nativeEvent.keyCode !== 229
    ) {
      event.preventDefault()
      send(input)
    }
  }

  const handleNewChat = () => {
    navigate(`/chat?employee=${employee.id}`)
  }

  const handlePickEmployee = (employeeId: string) => {
    setEmployeePickerOpen(false)
    if (sessionId) navigate(`/chat?employee=${employeeId}`)
    else if (employeeId !== employee.id) navigate(`/chat?employee=${employeeId}`)
  }

  const handleApproval = (
    messageId: string,
    partId: string,
    status: 'approved' | 'rejected',
  ) => {
    if (!session) return
    setApprovalStatus(session.id, messageId, partId, status)
    notify(status === 'approved' ? '已允许执行，已模拟完成' : '已取消这次操作')
  }

  const handleCopy = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(messageText(message))
      notify('已复制到剪贴板')
    } catch {
      notify('复制失败，请手动选择文本')
    }
  }

  const handleRegenerate = () => {
    if (!session) return
    let lastUserIndex = -1
    for (let index = session.messages.length - 1; index >= 0; index -= 1) {
      if (session.messages[index].role === 'user') {
        lastUserIndex = index
        break
      }
    }
    if (lastUserIndex === -1) return
    const prompt = messageText(session.messages[lastUserIndex]).split('\n\n附件：')[0]
    replaceMessages(session.id, session.messages.slice(0, lastUserIndex + 1))
    appendMessage(session.id, createAssistantReply(prompt, employee, knowledgeNames))
    notify('已重新生成回复')
  }

  const insertKnowledge = () => {
    if (knowledgeNames.length === 0) {
      notify('这位数字员工还没有绑定知识库')
      return
    }
    setInput((current) => `${current.replace(/\s+$/, '')}${current.trim() ? ' ' : ''}@${knowledgeNames[0]} `)
    textareaRef.current?.focus()
  }

  const renderThreadItems = (items: ChatSession[]) =>
    items.map((item) => {
      const itemEmployee = employeeById.get(item.employeeId)
      return (
        <Link
          to={`/chat/${item.id}`}
          key={item.id}
          className={`thread${item.id === sessionId ? ' thread-active' : ''}`}
          onClick={() => setSessionsOpen(false)}
        >
          <strong>{item.title}</strong>
          <small>
            {itemEmployee?.name ?? '数字员工'} · {formatRelative(item.updatedAt)}
          </small>
        </Link>
      )
    })

  return (
    <div className="chat-page">
      <h1 className="sr-only">对话</h1>
      {sessionsOpen ? (
        <button
          type="button"
          className="chat-sessions-backdrop"
          aria-label="关闭会话列表"
          onClick={() => setSessionsOpen(false)}
        />
      ) : null}
      <aside
        className={`chat-sessions${sessionsOpen ? ' chat-sessions-open' : ''}`}
        aria-label="会话列表"
      >
        <button type="button" className="new-chat-btn" onClick={handleNewChat}>
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          新对话
        </button>
        <label className="chat-search">
          <Search size={15} strokeWidth={1.8} aria-hidden="true" />
          <span className="sr-only">搜索会话</span>
          <input
            type="search"
            placeholder="搜索会话"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="chat-thread-list">
          {todaySessions.length > 0 ? (
            <>
              <div className="thread-group-label">今天</div>
              {renderThreadItems(todaySessions)}
            </>
          ) : null}
          {earlierSessions.length > 0 ? (
            <>
              <div className="thread-group-label">更早</div>
              {renderThreadItems(earlierSessions)}
            </>
          ) : null}
          {filteredSessions.length === 0 ? (
            <p className="thread-empty">没有找到匹配的会话。</p>
          ) : null}
        </div>
        <button type="button" className="chat-sessions-close" onClick={() => setSessionsOpen(false)}>
          <X size={16} aria-hidden="true" />
          关闭
        </button>
      </aside>

      <div className={`chat-room${contextOpen ? ' chat-room-with-context' : ''}`}>
        <div className="chat-main">
          <header className="chat-topbar">
            <div className="chat-identity">
              <button
                type="button"
                className="icon-button chat-sessions-toggle"
                aria-label="打开会话列表"
                onClick={() => setSessionsOpen(true)}
              >
                <PanelLeft size={18} strokeWidth={1.8} />
              </button>
              <Avatar name={employee.name} />
              <div>
                <strong>
                  {employee.role} · {employee.name}
                </strong>
                <small>
                  {employee.department} · {employee.status === 'active' ? '已启用' : '草稿'}
                </small>
              </div>
            </div>
            <div className="chat-topbar-actions">
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setEmployeePickerOpen(true)}
              >
                切换员工
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                aria-pressed={contextOpen}
                onClick={() => setContextOpen((open) => !open)}
              >
                <PanelRight size={15} strokeWidth={1.8} aria-hidden="true" />
                上下文
              </button>
            </div>
          </header>

          {!session ? (
            <section className="chat-empty">
              <span className="chat-avatar">{employee.name.trim().slice(-1)}</span>
              <h2>{employee.greeting || `今天，要处理什么${employee.role}的事？`}</h2>
              <p className="chat-empty-desc">
                {employee.description}
                {isContextReady ? ` 已接入 ${[...knowledgeNames, ...connectorNames].join('、')}。` : ''}
                涉及写入前，我会先问你。
              </p>
              <form className="composer" onSubmit={handleSubmit}>
                {attachedFile ? (
                  <div className="composer-attachment">
                    <FileText size={14} aria-hidden="true" />
                    <span>{attachedFile}</span>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="移除附件"
                      onClick={() => {
                        setAttachedFile(null)
                        if (fileInputRef.current) fileInputRef.current.value = ''
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null}
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`给${employee.role}${employee.name}发消息，或直接交办一件事…`}
                  aria-label="消息输入"
                />
                <div className="composer-bar">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="sr-only"
                    aria-label="添加附件"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) setAttachedFile(file.name)
                    }}
                  />
                  <button
                    type="button"
                    className="composer-tool"
                    aria-label="添加附件"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Paperclip size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="composer-tool composer-tool-text"
                    onClick={insertKnowledge}
                  >
                    @ 知识库
                  </button>
                  <button
                    type="submit"
                    className="send-btn"
                    aria-label="发送消息"
                    disabled={!input.trim()}
                  >
                    <ArrowUp size={17} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </form>
              <div className="chat-suggests" aria-label="示例任务">
                {suggestions.map((prompt) => (
                  <button
                    type="button"
                    className="suggest-btn"
                    key={prompt}
                    onClick={() => send(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              {isContextReady ? (
                <p className="chat-caps">
                  可用：{[...knowledgeNames, ...connectorNames].slice(0, 4).join(' · ')}
                </p>
              ) : null}
            </section>
          ) : (
            <div className="chat-scroll" ref={chatScrollRef}>
              <div className="chat-thread">
                {session.messages.map((message, index) => {
                  const isLastAssistant =
                    index === session.messages.length - 1 && message.role === 'assistant'
                  return (
                    <article
                      className={`message message-${message.role}`}
                      key={message.id}
                    >
                      {message.role === 'assistant' ? (
                        <Avatar name={employee.name} size="sm" />
                      ) : null}
                      <div className="message-body">
                        {message.parts.map((part, partIndex) =>
                          partElement(message, part, partIndex, handleApproval),
                        )}
                        {isLastAssistant ? (
                          <div className="message-actions">
                            <button
                              type="button"
                              className="message-action"
                              onClick={() => handleCopy(message)}
                            >
                              <Copy size={13} strokeWidth={1.8} aria-hidden="true" />
                              复制
                            </button>
                            <button
                              type="button"
                              className="message-action"
                              onClick={handleRegenerate}
                            >
                              <RefreshCw size={13} strokeWidth={1.8} aria-hidden="true" />
                              重新生成
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          )}

          {session ? (
            <form className="composer composer-docked" onSubmit={handleSubmit}>
              {attachedFile ? (
                <div className="composer-attachment">
                  <FileText size={14} aria-hidden="true" />
                  <span>{attachedFile}</span>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="移除附件"
                    onClick={() => {
                      setAttachedFile(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : null}
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`继续和${employee.name}聊…`}
                aria-label="消息输入"
              />
              <div className="composer-bar">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sr-only"
                  aria-label="添加附件"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) setAttachedFile(file.name)
                  }}
                />
                <button
                  type="button"
                  className="composer-tool"
                  aria-label="添加附件"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="composer-tool composer-tool-text"
                  onClick={insertKnowledge}
                >
                  @ 知识库
                </button>
                <button
                  type="submit"
                  className="send-btn"
                  aria-label="发送消息"
                  disabled={!input.trim()}
                >
                  <ArrowUp size={17} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </form>
          ) : null}
        </div>

        {contextOpen ? (
          <aside className="chat-context" aria-label="本次上下文">
            <div className="context-head">
              <div>
                <div className="eyebrow">会话范围</div>
                <h2>本次上下文</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="关闭上下文"
                onClick={() => setContextOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
            <p className="context-note">这些是这位数字员工当前能用的资料和外部能力。</p>

            <section className="context-section">
              <h3>数字员工</h3>
              <div className="context-person">
                <Avatar name={employee.name} size="sm" />
                <div>
                  <strong>{employee.name}</strong>
                  <small>{employee.role}</small>
                </div>
              </div>
            </section>
            <section className="context-section">
              <h3>知识库</h3>
              {knowledgeNames.length > 0 ? (
                knowledgeNames.map((name) => (
                  <div className="context-line" key={name}>
                    <FileText size={14} strokeWidth={1.8} aria-hidden="true" />
                    {name}
                  </div>
                ))
              ) : (
                <p className="context-empty">还没有绑定知识库。</p>
              )}
            </section>
            <section className="context-section">
              <h3>连接器</h3>
              {connectorNames.length > 0 ? (
                connectorNames.map((name) => (
                  <div className="context-line" key={name}>
                    <Link2 size={14} strokeWidth={1.8} aria-hidden="true" />
                    {name}
                  </div>
                ))
              ) : (
                <p className="context-empty">还没有绑定连接器。</p>
              )}
            </section>
            <section className="context-section">
              <h3>本次已调用</h3>
              {usedTools.length > 0 ? (
                usedTools.map(([name, count]) => (
                  <div className="context-usage" key={name}>
                    <span>{name}</span>
                    <span>{count} 次</span>
                  </div>
                ))
              ) : (
                <p className="context-empty">还没有调用任何工具。</p>
              )}
            </section>
          </aside>
        ) : null}
      </div>

      <Modal
        open={employeePickerOpen}
        title="切换数字员工"
        description="选择后会开始一段新对话；已有会话会保留在左侧。"
        onClose={closeEmployeePicker}
        size="sm"
      >
        <div className="employee-picker-list">
          {activeEmployees.map((item) => (
            <button
              type="button"
              className={`employee-picker-row${item.id === employee.id ? ' employee-picker-row-active' : ''}`}
              key={item.id}
              onClick={() => handlePickEmployee(item.id)}
            >
              <Avatar name={item.name} />
              <span>
                <strong>{item.name}</strong>
                <small>{item.role}</small>
              </span>
              {item.id === employee.id ? <Check size={16} aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}
