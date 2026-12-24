import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { buildInitialState } from './data/seed'
import {
  ApiError,
  apiCreateDepartment,
  apiGetCurrentUser,
  apiLogin,
  apiLogout,
  clearAuthToken,
  getAuthToken,
  saveAuthToken,
} from './lib/api'
import { newId } from './lib/utils'
import type {
  AppState,
  AuthSession,
  BackendNextStep,
  BackendUserProfile,
  ChatMessage,
  ChatSession,
  Connector,
  ConnectorTool,
  Department,
  DepartmentMember,
  DepartmentSummary,
  Employee,
  KnowledgeBase,
  KnowledgeDoc,
  ScheduledTask,
  TaskRun,
} from './types'

const STORAGE_KEY = 'dep-platform-demo-v5'

type EmployeeInput = Omit<Employee, 'id' | 'updatedAt' | 'departmentId'>

export type LoginResult =
  | { ok: true; destination: string }
  | { ok: false; message: string }

export interface AppViewState {
  auth: AuthSession | null
  nextStep: BackendNextStep | null
  activeDepartmentId: string | null
  departments: Department[]
  department: Department | null
  members: DepartmentMember[]
  employees: Employee[]
  knowledgeBases: KnowledgeBase[]
  connectors: Connector[]
  tasks: ScheduledTask[]
  sessions: ChatSession[]
}

interface AppStoreValue {
  state: AppViewState
  authReady: boolean
  login: (email: string, password: string) => Promise<LoginResult>
  logout: () => void
  enterDepartment: (department: DepartmentSummary) => void
  leaveDepartment: () => void
  completeOnboarding: (
    departmentName: string,
    adminName: string,
    adminEmail: string,
    password: string,
  ) => Promise<string>
  addEmployee: (input: EmployeeInput) => Employee
  updateEmployee: (id: string, patch: Partial<Omit<Employee, 'id'>>) => void
  addKnowledgeBase: (name: string, description: string) => KnowledgeBase
  updateKnowledgeBase: (id: string, patch: { name?: string; description?: string }) => void
  addKnowledgeDoc: (
    knowledgeId: string,
    doc: Pick<KnowledgeDoc, 'name' | 'fileType' | 'size'>,
  ) => KnowledgeDoc
  updateKnowledgeDoc: (
    knowledgeId: string,
    docId: string,
    patch: Partial<Omit<KnowledgeDoc, 'id'>>,
  ) => void
  updateConnector: (id: string, patch: Partial<Omit<Connector, 'id' | 'tools'>>) => void
  updateConnectorTool: (
    connectorId: string,
    toolId: string,
    patch: Partial<Omit<ConnectorTool, 'id'>>,
  ) => void
  addConnector: (name: string, description?: string) => Connector
  addTask: (input: Omit<ScheduledTask, 'id' | 'runs' | 'departmentId'>) => ScheduledTask
  updateTask: (id: string, patch: Partial<Omit<ScheduledTask, 'id'>>) => void
  addTaskRun: (taskId: string, run: TaskRun) => void
  createSession: (employeeId: string, title: string) => string
  appendMessage: (sessionId: string, message: ChatMessage) => void
  replaceMessages: (sessionId: string, messages: ChatMessage[]) => void
  setApprovalStatus: (
    sessionId: string,
    messageId: string,
    partId: string,
    status: 'approved' | 'rejected',
  ) => void
  resetState: () => void
}

const AppStoreContext = createContext<AppStoreValue | null>(null)

function loadState(): AppState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<AppState>
      if (
        (parsed.auth === null || (parsed.auth && typeof parsed.auth === 'object')) &&
        (parsed.nextStep === null ||
          parsed.nextStep === 'ONBOARDING' ||
          parsed.nextStep === 'DEPARTMENT_PICKER' ||
          parsed.nextStep === 'WORKSPACE') &&
        (parsed.activeDepartmentId === null || typeof parsed.activeDepartmentId === 'string') &&
        Array.isArray(parsed.departments) &&
        Array.isArray(parsed.members) &&
        Array.isArray(parsed.employees) &&
        Array.isArray(parsed.knowledgeBases) &&
        Array.isArray(parsed.connectors) &&
        Array.isArray(parsed.tasks) &&
        Array.isArray(parsed.sessions)
      ) {
        return parsed as AppState
      }
    }
  } catch {
    // Ignore a broken local demo cache and start the first-run flow.
  }
  return buildInitialState()
}

function toLocalAuth(user: BackendUserProfile): AuthSession {
  if (user.role === 'SUPER_ADMIN') {
    return {
      kind: 'super_admin',
      id: user.id,
      name: user.name,
      email: user.email,
      role: 'super_admin',
    }
  }
  if (!user.department) {
    throw new Error('账号没有关联部门')
  }
  return {
    kind: 'member',
    id: user.id,
    departmentId: user.department.id,
    name: user.name,
    email: user.email,
    role: user.role === 'ADMIN' ? 'admin' : 'member',
  }
}

/**
 * 后端返回的部门会同步成一份本地工作区元数据。主页面接口尚未实现，
 * 所以数字员工等数据仍使用浏览器中的演示数据；这份元数据让页面能按部门 ID 正常工作。
 */
function ensureBackendDepartment(
  state: AppState,
  department: { id: string; name: string; createdAt?: string },
  member?: {
    id?: string
    name: string
    email: string
    role: 'admin' | 'member'
    title?: string
  },
): AppState {
  let next = state
  if (!state.departments.some((item) => item.id === department.id)) {
    next = {
      ...next,
      departments: [
        ...next.departments,
        {
          id: department.id,
          name: department.name,
          createdAt: department.createdAt ?? new Date().toISOString(),
        },
      ],
    }
  }
  if (member) {
    const exists = next.members.some(
      (item) =>
        item.departmentId === department.id &&
        (member.email
          ? item.email.toLowerCase() === member.email.toLowerCase()
          : member.id
            ? item.id === member.id
            : false),
    )
    if (!exists) {
      next = {
        ...next,
        members: [
          ...next.members,
          {
            id: member.id ?? `backend-${member.role}-${department.id}`,
            departmentId: department.id,
            name: member.name,
            email: member.email,
            role: member.role,
            title: member.title ?? (member.role === 'admin' ? '部门管理员' : '成员'),
          },
        ],
      }
    }
  }
  return next
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [authReady, setAuthReady] = useState(false)
  const activeDepartmentId = state.activeDepartmentId

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be unavailable in restricted browser contexts; the app still works in memory.
    }
  }, [state])

  const activeDepartment =
    state.departments.find((department) => department.id === state.activeDepartmentId) ?? null

  const stateView = useMemo<AppViewState>(() => {
    const departmentId = state.activeDepartmentId
    return {
      auth: state.auth,
      nextStep: state.nextStep,
      activeDepartmentId: departmentId,
      departments: state.departments,
      department: activeDepartment,
      members: departmentId
        ? state.members.filter((member) => member.departmentId === departmentId)
        : [],
      employees: departmentId
        ? state.employees.filter((employee) => employee.departmentId === departmentId)
        : [],
      knowledgeBases: departmentId
        ? state.knowledgeBases.filter((knowledgeBase) => knowledgeBase.departmentId === departmentId)
        : [],
      connectors: departmentId
        ? state.connectors.filter((connector) => connector.departmentId === departmentId)
        : [],
      tasks: departmentId
        ? state.tasks.filter((task) => task.departmentId === departmentId)
        : [],
      sessions: departmentId
        ? state.sessions.filter((session) => session.departmentId === departmentId)
        : [],
    }
  }, [state, activeDepartment])

  useEffect(() => {
    let cancelled = false
    const restore = async () => {
      const token = getAuthToken()
      if (!token) {
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            auth: null,
            nextStep: null,
            activeDepartmentId: null,
          }))
          setAuthReady(true)
        }
        return
      }
      try {
        const result = await apiGetCurrentUser()
        if (cancelled) return
        const auth = toLocalAuth(result.user)
        setState((prev) => {
          let next: AppState = { ...prev, auth, nextStep: result.next }
          if (auth.kind === 'super_admin') {
            if (result.next === 'ONBOARDING') {
              next = { ...next, activeDepartmentId: null }
            } else if (
              next.activeDepartmentId &&
              !next.departments.some((department) => department.id === next.activeDepartmentId)
            ) {
              next = { ...next, activeDepartmentId: null }
            }
          } else if (result.user.department) {
            next = ensureBackendDepartment(
              next,
              { id: result.user.department.id, name: result.user.department.name },
              {
                id: result.user.id,
                name: result.user.name,
                email: result.user.email,
                role: result.user.role === 'ADMIN' ? 'admin' : 'member',
                title: result.user.role === 'ADMIN' ? '部门管理员' : '成员',
              },
            )
            next = { ...next, activeDepartmentId: result.user.department.id }
          }
          return next
        })
      } catch {
        if (cancelled) return
        clearAuthToken()
        setState((prev) => ({
          ...prev,
          auth: null,
          nextStep: null,
          activeDepartmentId: null,
        }))
      } finally {
        if (!cancelled) setAuthReady(true)
      }
    }
    void restore()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(
    async (emailInput: string, password: string): Promise<LoginResult> => {
      const email = emailInput.trim().toLowerCase()
      if (!email || !password) {
        return { ok: false, message: '请输入邮箱和密码。' }
      }
      try {
        const result = await apiLogin(email, password)
        const auth = toLocalAuth(result.user)
        if (auth.kind === 'member' && !result.user.department) {
          clearAuthToken()
          return { ok: false, message: '账号尚未关联可用部门。' }
        }
        saveAuthToken(result.token)
        setState((prev) => {
          let next: AppState = {
            ...prev,
            auth,
            nextStep: result.next,
            activeDepartmentId: null,
          }
          if (auth.kind === 'member' && result.user.department) {
            next = ensureBackendDepartment(
              next,
              { id: result.user.department.id, name: result.user.department.name },
              {
                id: result.user.id,
                name: result.user.name,
                email: result.user.email,
                role: result.user.role === 'ADMIN' ? 'admin' : 'member',
                title: result.user.role === 'ADMIN' ? '部门管理员' : '成员',
              },
            )
            next = { ...next, activeDepartmentId: result.user.department.id }
          }
          return next
        })
        const destination =
          result.next === 'ONBOARDING'
            ? '/onboarding'
            : result.next === 'DEPARTMENT_PICKER'
              ? '/departments'
              : '/'
        return { ok: true, destination }
      } catch (error) {
        return {
          ok: false,
          message: error instanceof ApiError ? error.message : '登录失败，请重试。',
        }
      }
    },
    [],
  )

  const logout = useCallback(() => {
    if (getAuthToken()) {
      void apiLogout().catch(() => undefined)
    }
    clearAuthToken()
    setState((prev) => ({
      ...prev,
      auth: null,
      nextStep: null,
      activeDepartmentId: null,
    }))
  }, [])

  const enterDepartment = useCallback((department: DepartmentSummary) => {
    setState((prev) => {
      if (prev.auth?.kind !== 'super_admin') return prev
      const next = ensureBackendDepartment(
        prev,
        { id: department.id, name: department.name, createdAt: department.createdAt },
        department.adminName
          ? {
              name: department.adminName,
              email: department.adminEmail ?? '',
              role: 'admin',
            }
          : undefined,
      )
      return { ...next, activeDepartmentId: department.id, nextStep: 'DEPARTMENT_PICKER' }
    })
  }, [])

  const leaveDepartment = useCallback(() => {
    setState((prev) =>
      prev.auth?.kind === 'super_admin'
        ? { ...prev, activeDepartmentId: null, nextStep: 'DEPARTMENT_PICKER' }
        : prev,
    )
  }, [])

  const completeOnboarding = useCallback(
    async (
      departmentName: string,
      adminName: string,
      adminEmail: string,
      password: string,
    ) => {
      const department = await apiCreateDepartment({
        name: departmentName.trim(),
        adminName: adminName.trim(),
        adminEmail: adminEmail.trim().toLowerCase(),
        password,
      })
      setState((prev) => {
        const next = ensureBackendDepartment(
          prev,
          { id: department.id, name: department.name, createdAt: department.createdAt },
          department.adminName
            ? {
                name: department.adminName,
                email: department.adminEmail ?? '',
                role: 'admin',
              }
            : undefined,
        )
        return { ...next, activeDepartmentId: department.id, nextStep: 'DEPARTMENT_PICKER' }
      })
      return department.id
    },
    [],
  )

  const addEmployee = useCallback(
    (input: EmployeeInput) => {
      if (!activeDepartmentId) throw new Error('No active department')
      const employee: Employee = {
        ...input,
        departmentId: activeDepartmentId,
        id: newId('emp'),
        updatedAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, employees: [...prev.employees, employee] }))
      return employee
    },
    [activeDepartmentId],
  )

  const updateEmployee = useCallback(
    (id: string, patch: Partial<Omit<Employee, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((employee) =>
          employee.id === id
            ? { ...employee, ...patch, updatedAt: new Date().toISOString() }
            : employee,
        ),
      }))
    },
    [],
  )

  const addKnowledgeBase = useCallback(
    (name: string, description: string) => {
      if (!activeDepartmentId) throw new Error('No active department')
      const knowledgeBase: KnowledgeBase = {
        id: newId('kb'),
        departmentId: activeDepartmentId,
        name: name.trim(),
        description: description.trim(),
        updatedAt: new Date().toISOString(),
        documents: [],
      }
      setState((prev) => ({ ...prev, knowledgeBases: [...prev.knowledgeBases, knowledgeBase] }))
      return knowledgeBase
    },
    [activeDepartmentId],
  )

  const updateKnowledgeBase = useCallback(
    (id: string, patch: { name?: string; description?: string }) => {
      setState((prev) => ({
        ...prev,
        knowledgeBases: prev.knowledgeBases.map((knowledgeBase) =>
          knowledgeBase.id === id
            ? { ...knowledgeBase, ...patch, updatedAt: new Date().toISOString() }
            : knowledgeBase,
        ),
      }))
    },
    [],
  )

  const addKnowledgeDoc = useCallback(
    (
      knowledgeId: string,
      doc: Pick<KnowledgeDoc, 'name' | 'fileType' | 'size'>,
    ): KnowledgeDoc => {
      const knowledgeDoc: KnowledgeDoc = {
        ...doc,
        id: newId('doc'),
        status: 'processing',
        progress: 0,
        updatedAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        knowledgeBases: prev.knowledgeBases.map((knowledgeBase) =>
          knowledgeBase.id === knowledgeId
            ? {
                ...knowledgeBase,
                updatedAt: new Date().toISOString(),
                documents: [knowledgeDoc, ...knowledgeBase.documents],
              }
            : knowledgeBase,
        ),
      }))
      return knowledgeDoc
    },
    [],
  )

  const updateKnowledgeDoc = useCallback(
    (knowledgeId: string, docId: string, patch: Partial<Omit<KnowledgeDoc, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        knowledgeBases: prev.knowledgeBases.map((knowledgeBase) =>
          knowledgeBase.id === knowledgeId
            ? {
                ...knowledgeBase,
                updatedAt: new Date().toISOString(),
                documents: knowledgeBase.documents.map((doc) =>
                  doc.id === docId
                    ? { ...doc, ...patch, updatedAt: new Date().toISOString() }
                    : doc,
                ),
              }
            : knowledgeBase,
        ),
      }))
    },
    [],
  )

  const updateConnector = useCallback(
    (id: string, patch: Partial<Omit<Connector, 'id' | 'tools'>>) => {
      setState((prev) => ({
        ...prev,
        connectors: prev.connectors.map((connector) =>
          connector.id === id ? { ...connector, ...patch } : connector,
        ),
      }))
    },
    [],
  )

  const updateConnectorTool = useCallback(
    (connectorId: string, toolId: string, patch: Partial<Omit<ConnectorTool, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        connectors: prev.connectors.map((connector) =>
          connector.id === connectorId
            ? {
                ...connector,
                tools: connector.tools.map((tool) =>
                  tool.id === toolId ? { ...tool, ...patch } : tool,
                ),
              }
            : connector,
        ),
      }))
    },
    [],
  )

  const addConnector = useCallback(
    (name: string, description = '自定义 MCP 连接') => {
      if (!activeDepartmentId) throw new Error('No active department')
      const connector: Connector = {
        id: newId('conn'),
        departmentId: activeDepartmentId,
        name: name.trim() || '未命名连接器',
        description,
        status: 'connected',
        lastTestedAt: new Date().toISOString(),
        tools: [
          {
            id: newId('tool'),
            name: '读取数据',
            description: '只读',
            mode: 'read',
            enabled: true,
            confirm: false,
          },
        ],
      }
      setState((prev) => ({ ...prev, connectors: [...prev.connectors, connector] }))
      return connector
    },
    [activeDepartmentId],
  )

  const addTask = useCallback(
    (input: Omit<ScheduledTask, 'id' | 'runs' | 'departmentId'>) => {
      if (!activeDepartmentId) throw new Error('No active department')
      const task: ScheduledTask = {
        ...input,
        departmentId: activeDepartmentId,
        id: newId('task'),
        runs: [],
      }
      setState((prev) => ({ ...prev, tasks: [...prev.tasks, task] }))
      return task
    },
    [activeDepartmentId],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<Omit<ScheduledTask, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
      }))
    },
    [],
  )

  const addTaskRun = useCallback((taskId: string, run: TaskRun) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? { ...task, runs: [run, ...task.runs] } : task,
      ),
    }))
  }, [])

  const createSession = useCallback(
    (employeeId: string, title: string) => {
      if (!activeDepartmentId) throw new Error('No active department')
      const now = new Date().toISOString()
      const sessionId = newId('session')
      const session: ChatSession = {
        id: sessionId,
        departmentId: activeDepartmentId,
        employeeId,
        title,
        createdAt: now,
        updatedAt: now,
        messages: [],
      }
      setState((prev) => ({ ...prev, sessions: [session, ...prev.sessions] }))
      return sessionId
    },
    [activeDepartmentId],
  )

  const appendMessage = useCallback((sessionId: string, message: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              messages: [...session.messages, message],
              updatedAt: message.createdAt,
            }
          : session,
      ),
    }))
  }, [])

  const replaceMessages = useCallback((sessionId: string, messages: ChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? { ...session, messages, updatedAt: new Date().toISOString() }
          : session,
      ),
    }))
  }, [])

  const setApprovalStatus = useCallback(
    (
      sessionId: string,
      messageId: string,
      partId: string,
      status: 'approved' | 'rejected',
    ) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((session) =>
          session.id !== sessionId
            ? session
            : {
                ...session,
                messages: session.messages.map((message) =>
                  message.id !== messageId
                    ? message
                    : {
                        ...message,
                        parts: message.parts.map((part) =>
                          part.type === 'approval' && part.id === partId
                            ? { ...part, status }
                            : part,
                        ),
                      },
                ),
              },
        ),
      }))
    },
    [],
  )

  const resetState = useCallback(() => {
    if (getAuthToken()) {
      void apiLogout().catch(() => undefined)
    }
    clearAuthToken()
    setState(buildInitialState())
  }, [])

  const value: AppStoreValue = {
    state: stateView,
    authReady,
    login,
    logout,
    enterDepartment,
    leaveDepartment,
    completeOnboarding,
    addEmployee,
    updateEmployee,
    addKnowledgeBase,
    updateKnowledgeBase,
    addKnowledgeDoc,
    updateKnowledgeDoc,
    updateConnector,
    updateConnectorTool,
    addConnector,
    addTask,
    updateTask,
    addTaskRun,
    createSession,
    appendMessage,
    replaceMessages,
    setApprovalStatus,
    resetState,
  }

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}

export function useAppStore(): AppStoreValue {
  const value = useContext(AppStoreContext)
  if (!value) throw new Error('useAppStore must be used inside AppProvider')
  return value
}
