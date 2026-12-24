export type EmployeeStatus = 'active' | 'draft' | 'disabled'

export interface Department {
  id: string
  name: string
  createdAt: string
}

export type AuthSession =
  | {
      kind: 'super_admin'
      id: string
      name: string
      email: string
      role: 'super_admin'
    }
  | {
      kind: 'member'
      id: string
      departmentId: string
      name: string
      email: string
      role: 'admin' | 'member'
    }

export interface DepartmentSummary extends Department {
  memberCount: number
  employeeCount: number
  adminName: string | null
  adminEmail: string | null
}

export type BackendNextStep = 'ONBOARDING' | 'DEPARTMENT_PICKER' | 'WORKSPACE'

export type BackendRole = 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER'

export interface BackendDepartmentRef {
  id: string
  name: string
}

export interface BackendUserProfile {
  id: string
  name: string
  email: string
  role: BackendRole
  department: BackendDepartmentRef | null
}

export interface BackendLoginResponse {
  token: string
  tokenType: string
  expiresAt: string
  user: BackendUserProfile
  next: BackendNextStep
}

export interface BackendCurrentUserResponse {
  user: BackendUserProfile
  next: BackendNextStep
}

export interface Employee {
  id: string
  name: string
  role: string
  department: string
  departmentId: string
  description: string
  greeting: string
  systemPrompt: string
  model: string
  status: EmployeeStatus
  knowledgeIds: string[]
  connectorIds: string[]
  prompts: string[]
  updatedAt: string
}

export type DocumentStatus = 'ready' | 'processing' | 'failed'

export interface KnowledgeDoc {
  id: string
  name: string
  fileType: 'PDF' | 'Markdown' | 'DOCX' | 'TXT'
  size: string
  status: DocumentStatus
  progress?: number
  chunks?: number
  updatedAt: string
  error?: string
}

export interface KnowledgeBase {
  id: string
  departmentId: string
  name: string
  description: string
  updatedAt: string
  documents: KnowledgeDoc[]
}

export type ConnectorStatus = 'connected' | 'reauth' | 'disabled' | 'error'

export interface ConnectorTool {
  id: string
  name: string
  description: string
  mode: 'read' | 'write'
  enabled: boolean
  confirm: boolean
}

export interface Connector {
  id: string
  departmentId: string
  name: string
  description: string
  status: ConnectorStatus
  expiresInDays?: number
  lastTestedAt?: string
  tools: ConnectorTool[]
}

export interface TaskRun {
  id: string
  at: string
  status: 'success' | 'failed'
  durationSec?: number
  error?: string
  sessionId?: string
}

export interface ScheduledTask {
  id: string
  departmentId: string
  name: string
  employeeId: string
  prompt: string
  days: number[]
  time: string
  timezone: string
  enabled: boolean
  runs: TaskRun[]
}

export interface SourceItem {
  title: string
  meta: string
  excerpt?: string
}

export type MessagePart =
  | { type: 'text'; text: string }
  | { type: 'reasoning'; text: string }
  | {
      type: 'tool'
      id: string
      name: string
      label: string
      detail?: string
      status: 'done' | 'error' | 'running'
    }
  | { type: 'sources'; items: SourceItem[] }
  | {
      type: 'approval'
      id: string
      title: string
      description: string
      actionLabel?: string
      status: 'pending' | 'approved' | 'rejected'
    }

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  createdAt: string
  parts: MessagePart[]
}

export interface ChatSession {
  id: string
  departmentId: string
  employeeId: string
  title: string
  createdAt: string
  updatedAt: string
  messages: ChatMessage[]
}

export interface AppState {
  auth: AuthSession | null
  nextStep: BackendNextStep | null
  activeDepartmentId: string | null
  departments: Department[]
  members: DepartmentMember[]
  employees: Employee[]
  knowledgeBases: KnowledgeBase[]
  connectors: Connector[]
  tasks: ScheduledTask[]
  sessions: ChatSession[]
}

export interface DepartmentMember {
  id: string
  departmentId: string
  name: string
  email: string
  role: 'admin' | 'member'
  title: string
  passwordHash?: string
}
