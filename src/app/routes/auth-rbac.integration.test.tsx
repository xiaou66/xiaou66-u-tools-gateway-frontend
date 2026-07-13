/**
 * 认证与 RBAC 集成验收测试。
 *
 * 该文件以严格的 Fetch 协议桩替代后端，但保留统一 HTTP、Token、认证
 * Provider、真实认证页面、路由守卫和权限导航，验证浏览器中的完整状态流转。
 */
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/features/auth/AuthProvider'
import type { AuthIdentity } from '@/features/auth/types'
import { useAuth } from '@/features/auth/useAuth'
import { getToken, setToken } from '@/shared/api/token'
import { appRoutes } from './router'

const SESSION_TOKEN = 'integration-session-token'
const REAUTHENTICATED_TOKEN = 'reauthenticated-session-token'
const LOGIN_PASSWORD = 'initial-password-123'
const REPLACEMENT_PASSWORD = 'replacement-password-456'
const JSON_CONTENT_TYPE = 'application/json'
const SENSITIVE_INVALID_JSON = 'S3CR3T'

/** 运行概览正文仅用于识别真实守卫选择的最终页面。 */
vi.mock('@/pages/console/dashboard/DashboardPage', () => ({ DashboardPage: () => <h1>运行概览页面</h1> }))
/** MCP 审计正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/audit/AuditLogsPage', () => ({ AuditLogsPage: () => <h1>MCP 审计页面</h1> }))
/** 系统审计正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/system-audit/SystemAuditPage', () => ({ SystemAuditPage: () => <h1>系统审计页面</h1> }))
/** 场景正文仅用于识别权限默认落点。 */
vi.mock('@/pages/console/scenarios/ScenariosPage', () => ({ ScenariosPage: () => <h1>场景页面</h1> }))
/** 技能正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/skills/SkillsPage', () => ({ SkillsPage: () => <h1>技能页面</h1> }))
/** 能力正文用于识别权限刷新后的新落点，并允许重新访问旧项目路径。 */
vi.mock('@/pages/console/capabilities/CapabilitiesPage', async () => {
  const { Link } = await import('react-router')
  return {
    CapabilitiesPage: () => (
      <section>
        <h1>能力页面</h1>
        <Link to="/console/projects">访问旧项目路径</Link>
      </section>
    ),
  }
})
/** MCP Server 正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/mcp/McpServersPage', () => ({ McpServersPage: () => <h1>MCP Server 页面</h1> }))
/** 上下文调试正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/prepare/PrepareContextPage', () => ({ PrepareContextPage: () => <h1>上下文调试页面</h1> }))
/** 用户正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/users/UsersPage', () => ({ UsersPage: () => <h1>用户页面</h1> }))
/** 角色正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/roles/RolesPage', () => ({ RolesPage: () => <h1>角色页面</h1> }))
/** 权限目录正文仅用于隔离页面自身数据请求。 */
vi.mock('@/pages/console/permissions/PermissionsPage', () => ({ PermissionsPage: () => <h1>权限目录页面</h1> }))
/** MCP Token 正文用于验证所有登录用户都可访问的最终落点。 */
vi.mock('@/pages/console/tokens/McpTokensPage', () => ({ McpTokensPage: () => <h1>MCP Token 页面</h1> }))

/**
 * 项目正文保留两种可观察交互：访问另一受保护 URL，以及通过真实统一 HTTP
 * 发出业务请求；自身的列表加载不参与认证主链。
 */
vi.mock('@/pages/console/projects/ProjectsPage', async () => {
  const { apiGet } = await import('@/shared/api/http')
  const { Link } = await import('react-router')
  return {
    ProjectsPage: () => (
      <section>
        <h1>项目页面</h1>
        <Link to="/console/capabilities">访问能力页面</Link>
        <button type="button" onClick={() => void apiGet('/admin/ai/projects/page').catch(() => undefined)}>
          发起项目请求
        </button>
      </section>
    ),
  }
})

/** Fetch 协议桩可以检查但不会持久记录的请求视图。 */
type ProtocolRequest = {
  /** HTTP 方法。 */
  method: string
  /** 仅包含路径与查询参数的 URL。 */
  url: string
  /** 请求头只在当前响应处理器内使用。 */
  headers: Headers
  /** 解析 JSON 请求体，不在协议记录中保存原文。 */
  readJson: () => unknown
}

/** 单个有序后端协议步骤。 */
type ProtocolStep = {
  /** 预期 HTTP 方法。 */
  method: string
  /** 预期路径与查询参数。 */
  url: string
  /** 校验非公开数据并生成真实 CommonResult 响应。 */
  respond: (request: ProtocolRequest) => Response
}

/** 登录协议步骤的具名配置，支持同一用例建立不同用户的新会话。 */
type LoginStepOptions = {
  /** 服务端返回的新身份。 */
  responseIdentity: AuthIdentity
  /** 登录用户名。 */
  username?: string
  /** 登录密码。 */
  password?: string
}

/** 受保护响应步骤的具名配置，避免认证协议参数依赖位置记忆。 */
type ProtectedStepOptions = {
  /** 预期 HTTP 方法。 */
  method: string
  /** 预期路径与查询参数。 */
  url: string
  /** CommonResult 业务码。 */
  code: number
  /** CommonResult 数据。 */
  data: unknown
  /** 可选业务提示。 */
  msg?: string
}

/** 不含 Header 与 Body 的非敏感请求记录。 */
type RequestRecord = Pick<ProtocolRequest, 'method' | 'url'>

/** 严格协议桩公开给测试的验收状态。 */
type FetchProtocol = {
  /** 已按顺序成功匹配的非敏感请求。 */
  records: RequestRecord[]
  /** 断言没有未知请求且所有预期步骤均已消费。 */
  verify: () => void
}

const activeProtocols: FetchProtocol[] = []

/** 构造后端身份快照，调用方只覆盖当前场景关心的授权差异。 */
function identity(overrides: Partial<AuthIdentity> = {}): AuthIdentity {
  return {
    token: null,
    user: { id: 7, username: 'operator', displayName: '操作员' },
    roles: ['config_admin'],
    permissions: ['ai:project:read'],
    mustChangePassword: false,
    ...overrides,
  }
}

/** 返回符合后端统一响应契约的 HTTP 200。 */
function commonResult(code: number, data: unknown, msg = ''): Response {
  return new Response(JSON.stringify({ code, data, msg }), {
    status: 200,
    headers: { 'Content-Type': JSON_CONTENT_TYPE },
  })
}

/**
 * 解析协议请求中的 JSON Body。
 *
 * 解析失败只能暴露请求定位信息；原始 Body 可能包含认证数据，不能沿用
 * `JSON.parse` 的错误消息。非字符串 Body 也显式失败，不做默认或降级解析。
 */
function parseJsonBody(body: BodyInit | null | undefined, request: RequestRecord): unknown {
  if (typeof body !== 'string') {
    throw new Error(`JSON 请求体不可读取：${request.method} ${request.url}`)
  }

  try {
    return JSON.parse(body)
  } catch {
    throw new Error(`JSON 请求体解析失败：${request.method} ${request.url}`)
  }
}

/** 将 Fetch 入参转换为不泄露认证数据的请求视图。 */
function toProtocolRequest(input: RequestInfo | URL, init?: RequestInit): ProtocolRequest {
  const request = input instanceof Request ? input : null
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const parsedUrl = new URL(rawUrl, 'http://integration.local')
  const body = init?.body
  const record = {
    method: (init?.method ?? request?.method ?? 'GET').toUpperCase(),
    url: `${parsedUrl.pathname}${parsedUrl.search}`,
  }
  return {
    ...record,
    headers: new Headers(init?.headers ?? request?.headers),
    readJson: () => parseJsonBody(body, record),
  }
}

/**
 * 安装按顺序消费的 Fetch 协议桩。
 *
 * 未知 method + URL 会立即抛错并在收尾校验再次报告；请求 Body 与 Header
 * 不进入调用记录，避免测试失败输出认证数据。
 */
function installFetchProtocol(steps: readonly ProtocolStep[]): FetchProtocol {
  let cursor = 0
  let unexpectedRequest: RequestRecord | null = null
  const records: RequestRecord[] = []

  const fetchStub = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = toProtocolRequest(input, init)
    const step = steps[cursor]
    if (!step || step.method !== request.method || step.url !== request.url) {
      unexpectedRequest = { method: request.method, url: request.url }
      throw new Error(`未匹配的 Fetch 请求：${request.method} ${request.url}`)
    }

    cursor += 1
    records.push({ method: request.method, url: request.url })
    return step.respond(request)
  }

  const protocol: FetchProtocol = {
    records,
    verify: () => {
      if (unexpectedRequest) {
        throw new Error(`存在未匹配的 Fetch 请求：${unexpectedRequest.method} ${unexpectedRequest.url}`)
      }
      if (cursor !== steps.length) {
        const missing = steps[cursor]
        throw new Error(`缺少预期 Fetch 请求：${missing.method} ${missing.url}`)
      }
    },
  }
  activeProtocols.push(protocol)
  vi.stubGlobal('fetch', fetchStub)
  return protocol
}

/** 校验受保护请求携带当前 Token，但不在错误中输出 Token 值。 */
function requireSessionHeader(request: ProtocolRequest): void {
  if (request.headers.get('token') !== SESSION_TOKEN) {
    throw new Error(`受保护请求缺少有效 Token Header：${request.method} ${request.url}`)
  }
}

/** 校验匿名请求不得携带历史 Token。 */
function requireAnonymousRequest(request: ProtocolRequest): void {
  if (request.headers.has('token')) {
    throw new Error(`匿名请求不应携带 Token Header：${request.method} ${request.url}`)
  }
}

/** 校验认证请求体，不在失败消息中输出密码或请求体内容。 */
function requireJsonBody(request: ProtocolRequest, expected: Record<string, string>): void {
  if (JSON.stringify(request.readJson()) !== JSON.stringify(expected)) {
    throw new Error(`认证请求体不符合协议：${request.method} ${request.url}`)
  }
}

/** 声明登录步骤，并在响应前验证匿名 Header 和真实请求体。 */
function loginStep({ responseIdentity, username = 'operator', password = LOGIN_PASSWORD }: LoginStepOptions): ProtocolStep {
  return {
    method: 'POST',
    url: '/admin/system/auth/login',
    respond: (request) => {
      requireAnonymousRequest(request)
      requireJsonBody(request, { username, password })
      return commonResult(0, responseIdentity)
    },
  }
}

/** 声明首次改密步骤，并验证 Token Header 与真实请求体。 */
function changePasswordStep(): ProtocolStep {
  return {
    method: 'PUT',
    url: '/admin/system/auth/change-password',
    respond: (request) => {
      requireSessionHeader(request)
      requireJsonBody(request, { currentPassword: LOGIN_PASSWORD, newPassword: REPLACEMENT_PASSWORD })
      return commonResult(0, true)
    },
  }
}

/** 声明受保护响应步骤，并验证当前请求使用已持久化 Token。 */
function protectedStep({ method, url, code, data, msg = '' }: ProtectedStepOptions): ProtocolStep {
  return {
    method,
    url,
    respond: (request) => {
      requireSessionHeader(request)
      return commonResult(code, data, msg)
    },
  }
}

/** 在路由树外观察非敏感会话路径状态，避免重新登录掩盖 401 清理行为。 */
function AuthPathObserver() {
  const { lastAccessiblePath } = useAuth()
  return <output aria-label="最近有权页面">{lastAccessiblePath ?? '无'}</output>
}

/** 在真实 Provider 下同时渲染安全观察者与应用路由。 */
function renderApplication(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(
    <AuthProvider>
      <AuthPathObserver />
      <RouterProvider router={router} />
    </AuthProvider>,
  )
  return router
}

/** 使用 Token 模块建立已存在的浏览器会话。 */
function restoreSession(): void {
  setToken(SESSION_TOKEN)
}

describe('认证与 RBAC 集成主链', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(() => {
    try {
      for (const protocol of activeProtocols) {
        protocol.verify()
      }
    } finally {
      activeProtocols.length = 0
      vi.unstubAllGlobals()
    }
  })

  /** 非法 JSON 只能报告请求定位信息，不能把原始 Body 带入失败输出。 */
  it('协议桩隐藏非法 JSON 请求体', () => {
    const request = toProtocolRequest('/admin/system/auth/login', {
      method: 'POST',
      body: SENSITIVE_INVALID_JSON,
    })
    let errorMessage = ''

    try {
      request.readJson()
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : ''
    }

    expect(errorMessage.includes(SENSITIVE_INVALID_JSON)).toBe(false)
    expect(errorMessage === 'JSON 请求体解析失败：POST /admin/system/auth/login').toBe(true)
  })

  /** 匿名深链必须经登录、强制改密和 me 刷新后按最新权限选择默认页。 */
  it('完成匿名登录与首次改密，并按服务端最新权限进入第一个可访问页面', async () => {
    const user = userEvent.setup()
    const protocol = installFetchProtocol([
      loginStep({ responseIdentity: identity({
        token: SESSION_TOKEN,
        permissions: ['ai:dashboard:read'],
        mustChangePassword: true,
      }) }),
      changePasswordStep(),
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({
        permissions: ['ai:scenario:read', 'ai:project:read'],
      }) }),
    ])
    renderApplication('/console/projects')

    expect(await screen.findByRole('heading', { name: '登录后台' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('用户名'), 'operator')
    await user.type(screen.getByLabelText('密码'), LOGIN_PASSWORD)
    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(await screen.findByRole('heading', { name: '修改密码' })).toBeInTheDocument()
    expect(getToken() === SESSION_TOKEN).toBe(true)
    await user.type(screen.getByLabelText('当前密码'), LOGIN_PASSWORD)
    await user.type(screen.getByLabelText('新密码'), REPLACEMENT_PASSWORD)
    await user.click(screen.getByRole('button', { name: '修改密码' }))

    expect(await screen.findByRole('heading', { name: '项目页面' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '项目' })).toHaveAttribute('aria-current', 'page')
    expect(protocol.records).toEqual([
      { method: 'POST', url: '/admin/system/auth/login' },
      { method: 'PUT', url: '/admin/system/auth/change-password' },
      { method: 'GET', url: '/admin/system/auth/me' },
    ])
  })

  /** 无任何角色权限的登录结果必须落到所有用户可管理的 MCP Token 页面。 */
  it('无角色用户登录后进入 MCP Token 自助页面', async () => {
    const user = userEvent.setup()
    installFetchProtocol([
      loginStep({ responseIdentity: identity({ token: SESSION_TOKEN, roles: [], permissions: [] }) }),
    ])
    renderApplication('/console/projects')

    await user.type(await screen.findByLabelText('用户名'), 'operator')
    await user.type(screen.getByLabelText('密码'), LOGIN_PASSWORD)
    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(await screen.findByRole('heading', { name: 'MCP Token 页面' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'MCP Token' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: '项目' })).not.toBeInTheDocument()
  })

  /** 业务 403 保留会话、重读权限，并让当前路由和导航立即使用新身份。 */
  it('业务 403 后保留 Token 并刷新导航与当前路由', async () => {
    const user = userEvent.setup()
    restoreSession()
    installFetchProtocol([
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({
        permissions: ['ai:project:read', 'ai:capability:read'],
      }) }),
      protectedStep({ method: 'GET', url: '/admin/ai/projects/page', code: 403, data: null, msg: '无权执行此操作' }),
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({ permissions: ['ai:capability:read'] }) }),
    ])
    renderApplication('/console/projects')

    expect(await screen.findByRole('heading', { name: '项目页面' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '发起项目请求' }))

    expect(await screen.findByRole('heading', { name: '无权访问' })).toBeInTheDocument()
    expect(getToken() === SESSION_TOKEN).toBe(true)
    expect(screen.queryByRole('link', { name: '项目' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '能力' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '返回可访问页面' }))
    expect(await screen.findByRole('heading', { name: '能力页面' })).toBeInTheDocument()
  })

  /** 403 返回优先使用权限仍有效的最近业务页面。 */
  it('无权深链返回仍有权限的上一页', async () => {
    const user = userEvent.setup()
    restoreSession()
    installFetchProtocol([
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({ permissions: ['ai:project:read'] }) }),
    ])
    renderApplication('/console/projects')

    expect(await screen.findByRole('heading', { name: '项目页面' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: '访问能力页面' }))
    expect(await screen.findByRole('heading', { name: '无权访问' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '返回可访问页面' }))
    expect(await screen.findByRole('heading', { name: '项目页面' })).toBeInTheDocument()
  })

  /** 窗口重新聚焦必须以 me 的最新权限同时更新导航和当前路由。 */
  it('窗口重新获得焦点时刷新身份权限', async () => {
    restoreSession()
    installFetchProtocol([
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({ permissions: ['ai:project:read'] }) }),
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({ permissions: ['ai:dashboard:read'] }) }),
    ])
    renderApplication('/console/projects')

    expect(await screen.findByRole('heading', { name: '项目页面' })).toBeInTheDocument()
    act(() => window.dispatchEvent(new Event('focus')))

    expect(await screen.findByRole('heading', { name: '无权访问' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '项目' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '运行概览' })).toBeInTheDocument()
  })

  /** 业务 401 后的新用户不能继承旧用户最近有权页面。 */
  it('业务 401 清理会话并让重新登录用户按自身权限处理旧路径', async () => {
    const user = userEvent.setup()
    restoreSession()
    installFetchProtocol([
      protectedStep({ method: 'GET', url: '/admin/system/auth/me', code: 0, data: identity({ permissions: ['ai:project:read'] }) }),
      protectedStep({ method: 'GET', url: '/admin/ai/projects/page', code: 401, data: null, msg: '登录状态已失效' }),
      loginStep({
        username: 'capability-operator',
        responseIdentity: identity({
          token: REAUTHENTICATED_TOKEN,
          user: { id: 8, username: 'capability-operator', displayName: '能力操作员' },
          roles: ['capability_viewer'],
          permissions: ['ai:capability:read'],
        }),
      }),
    ])
    renderApplication('/console/projects')

    expect(await screen.findByRole('heading', { name: '项目页面' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '项目' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('最近有权页面')).toHaveTextContent('/console/projects'))
    await user.click(screen.getByRole('button', { name: '发起项目请求' }))

    expect(await screen.findByRole('heading', { name: '登录后台' })).toBeInTheDocument()
    await waitFor(() => expect(getToken() === null).toBe(true))
    expect(screen.queryByRole('navigation', { name: '控制台导航' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('最近有权页面')).toHaveTextContent(/^无$/)

    await user.type(screen.getByLabelText('用户名'), 'capability-operator')
    await user.type(screen.getByLabelText('密码'), LOGIN_PASSWORD)
    await user.click(screen.getByRole('button', { name: '登录' }))
    expect(await screen.findByRole('heading', { name: '能力页面' })).toBeInTheDocument()
    expect(getToken() === REAUTHENTICATED_TOKEN).toBe(true)

    await user.click(screen.getByRole('link', { name: '访问旧项目路径' }))
    expect(await screen.findByRole('heading', { name: '无权访问' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '返回可访问页面' }))
    expect(await screen.findByRole('heading', { name: '能力页面' })).toBeInTheDocument()
  })
})
