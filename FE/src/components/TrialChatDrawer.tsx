import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { Avatar } from './ui'
import { createAssistantReply } from '../lib/replies'
import type { Employee } from '../types'

interface TrialMessage {
  id: number
  role: 'assistant' | 'user'
  text: string
}

export function TrialChatDrawer({
  employee,
  knowledgeNames,
  open,
  onClose,
}: {
  employee: Employee
  knowledgeNames: string[]
  open: boolean
  onClose: () => void
}) {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<TrialMessage[]>([])
  const nextId = useRef(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    setInput('')
    setMessages([])
    window.requestAnimationFrame(() => inputRef.current?.focus())
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!open) return null

  const send = () => {
    const text = input.trim()
    if (!text) return
    nextId.current += 1
    const user: TrialMessage = { id: nextId.current, role: 'user', text }
    const reply = createAssistantReply(text, employee, knowledgeNames)
    const replyText = reply.parts
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join('\n\n')
    nextId.current += 1
    const assistant: TrialMessage = { id: nextId.current, role: 'assistant', text: replyText }
    setMessages((prev) => [...prev, user, assistant])
    setInput('')
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    send()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      send()
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        className="trial-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`与${employee.name}试聊`}
      >
        <header className="trial-head">
          <div>
            <div className="eyebrow">试聊 · 使用当前草稿</div>
            <h2>先问 {employee.name} 一个问题</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭试聊">
            <X size={18} />
          </button>
        </header>
        <div className="trial-thread" aria-live="polite">
          <div className="trial-assistant-intro">
            <Avatar name={employee.name} size="sm" />
            <p>{employee.greeting || employee.description}</p>
          </div>
          {messages.map((message) => (
            <div key={message.id} className={`trial-message trial-${message.role}`}>
              {message.role === 'assistant' ? <Avatar name={employee.name} size="sm" /> : null}
              <div className="trial-bubble">{message.text}</div>
            </div>
          ))}
        </div>
        <form className="trial-composer" onSubmit={onSubmit}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={`问 ${employee.role} · ${employee.name} 一个问题…`}
            aria-label="试聊输入"
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!input.trim()}>
            发送
          </button>
        </form>
        <p className="trial-note">试聊不会写入正式会话，也不会调用真实的外部系统。</p>
      </aside>
    </div>
  )
}
