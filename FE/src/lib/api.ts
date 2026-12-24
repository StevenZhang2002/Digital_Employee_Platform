import type {
  BackendCurrentUserResponse,
  BackendLoginResponse,
  DepartmentSummary,
} from '../types'

const AUTH_TOKEN_KEY = 'dep-platform-auth-token'
const envBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()

function defaultBaseUrl(): string {
  if (typeof window === 'undefined') return 'http://127.0.0.1:8080'
  return `${window.location.protocol}//${window.location.hostname}:8080`
}

const API_BASE_URL = (envBaseUrl || defaultBaseUrl()).replace(/\/$/, '')

interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveAuthToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  } catch {
    // Memory-only login still works if localStorage is unavailable.
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // Ignore storage access failures.
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (auth) {
    const token = getAuthToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('无法连接后端服务，请确认后端已启动。', 0)
  }

  let envelope: ApiEnvelope<T> | null = null
  const text = await response.text()
  if (text) {
    try {
      envelope = JSON.parse(text) as ApiEnvelope<T>
    } catch {
      envelope = null
    }
  }

  if (!response.ok || !envelope || envelope.code < 200 || envelope.code >= 300) {
    throw new ApiError(
      envelope?.message || `请求失败（HTTP ${response.status}）。`,
      response.status,
    )
  }
  return envelope.data
}

export function apiLogin(email: string, password: string): Promise<BackendLoginResponse> {
  return request<BackendLoginResponse>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
}

export function apiGetCurrentUser(): Promise<BackendCurrentUserResponse> {
  return request<BackendCurrentUserResponse>('/api/auth/me')
}

export function apiLogout(): Promise<void> {
  return request<void>('/api/auth/logout', { method: 'POST' })
}

export function apiListDepartments(): Promise<DepartmentSummary[]> {
  return request<DepartmentSummary[]>('/api/departments')
}

export function apiCreateDepartment(input: {
  name: string
  adminName: string
  adminEmail: string
  password: string
}): Promise<DepartmentSummary> {
  return request<DepartmentSummary>('/api/departments', {
    method: 'POST',
    body: input,
  })
}
