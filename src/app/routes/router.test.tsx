/**
 * 应用认证与权限路由测试。
 *
 * 该文件使用真实路由声明验证认证状态机和 403 返回策略；业务页面正文替换为
 * 轻量组件，确保失败只反映路由行为。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, Outlet, RouterProvider, createMemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '@/features/auth/types'
import * as permissionDeclarations from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import { appRoutes } from './router'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/pages/login/LoginPage', () => ({ LoginPage: () => <p>登录页面</p> }))
vi.mock('@/pages/change-password/ChangePasswordPage', () => ({ ChangePasswordPage: () => <p>修改密码页面</p> }))
vi.mock('@/pages/console/ConsoleLayout', () => ({
  ConsoleLayout: () => (
    <div>
      <Link to="/console/capabilities">访问能力页面</Link>
      <Outlet />
    </div>
  ),
}))
vi.mock('@/pages/console/dashboard/DashboardPage', () => ({ DashboardPage: () => <p>运行概览页面</p> }))
vi.mock('@/pages/console/audit/AuditLogsPage', () => ({ AuditLogsPage: () => <p>MCP 审计页面</p> }))
vi.mock('@/pages/console/projects/ProjectsPage', () => ({ ProjectsPage: () => <p>项目页面</p> }))
vi.mock('@/pages/console/scenarios/ScenariosPage', () => ({ ScenariosPage: () => <p>场景页面</p> }))
vi.mock('@/pages/console/skills/SkillsPage', () => ({ SkillsPage: () => <p>技能页面</p> }))
vi.mock('@/pages/console/capabilities/CapabilitiesPage', () => ({ CapabilitiesPage: () => <p>能力页面</p> }))
vi.mock('@/pages/console/mcp/McpServersPage', () => ({ McpServersPage: () => <p>MCP Server 页面</p> }))
vi.mock('@/pages/console/tokens/McpTokensPage', () => ({ McpTokensPage: () => <p>MCP Token 页面</p> }))
vi.mock('@/pages/console/prepare/PrepareContextPage', () => ({ PrepareContextPage: () => <p>上下文调试页面</p> }))
vi.mock('@/pages/console/system-audit/SystemAuditPage', () => ({ SystemAuditPage: () => <p>系统审计页面</p> }))
vi.mock('@/pages/console/users/UsersPage', () => ({ UsersPage: () => <p>用户页面</p> }))
vi.mock('@/pages/console/roles/RolesPage', () => ({ RolesPage: () => <p>角色页面</p> }))
vi.mock('@/pages/console/permissions/PermissionsPage', () => ({ PermissionsPage: () => <p>权限目录页面</p> }))

const mockedUseAuth = vi.mocked(useAuth)
let authState: AuthContextValue
let rememberedPath: string | null

/** 构造可按用例覆盖的认证上下文。 */
function authenticated(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: 'authenticated',
    identity: {
      token: null,
      user: { id: 7, username: 'operator', displayName: '操作员' },
      roles: ['config_admin'],
      permissions: ['ai:project:read'],
      mustChangePassword: false,
    },
    error: null,
    lastAccessiblePath: null,
    login: vi.fn(),
    logout: vi.fn(),
    changePassword: vi.fn(),
    refresh: vi.fn(),
    hasPermission: vi.fn((code: string) => Boolean(authState.identity?.permissions.includes(code))),
    rememberAccessiblePath: vi.fn((path: string) => {
      rememberedPath = path
    }),
    ...overrides,
  }
}

/** 在指定初始地址渲染应用路由。 */
function renderRoute(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  return render(<RouterProvider router={router} />)
}

describe('认证与权限路由', () => {
  beforeEach(() => {
    rememberedPath = null
    authState = authenticated()
    mockedUseAuth.mockImplementation(() => ({
      ...authState,
      lastAccessiblePath: rememberedPath,
    }))
  })

  /** 控制台子路由顺序和 segment 必须与共享页面描述符一致。 */
  it('由共享页面描述符声明控制台子路由', () => {
    const declarations = permissionDeclarations as typeof permissionDeclarations & {
      CONSOLE_PAGES?: Array<{ segment: string }>
    }
    const consoleRoute = appRoutes.find((route) => route.path === '/console')
    const childSegments = consoleRoute?.children?.filter((route) => route.path).map((route) => route.path)

    expect(declarations.CONSOLE_PAGES).toBeDefined()
    expect(childSegments).toEqual(declarations.CONSOLE_PAGES?.map((page) => page.segment))
  })

  /** 未认证用户不能通过深链进入控制台。 */
  it('匿名访问业务页时进入登录页', async () => {
    authState = authenticated({ status: 'anonymous', identity: null })
    renderRoute('/console/projects')
    expect(await screen.findByText('登录页面')).toBeInTheDocument()
  })

  /** 强制改密优先于任何业务权限。 */
  it('强制改密用户访问业务页时只进入改密页', async () => {
    authState = authenticated({
      identity: { ...authenticated().identity!, mustChangePassword: true },
    })
    renderRoute('/console/projects')
    expect(await screen.findByText('修改密码页面')).toBeInTheDocument()
    expect(screen.queryByText('项目页面')).not.toBeInTheDocument()
  })

  /** 强制改密限制覆盖未知 URL，不能通过 404 离开唯一允许页面。 */
  it('强制改密用户访问未知 URL 时仍进入改密页', async () => {
    authState = authenticated({
      identity: { ...authenticated().identity!, mustChangePassword: true },
    })
    renderRoute('/unknown-path')
    expect(await screen.findByText('修改密码页面')).toBeInTheDocument()
  })

  /** 手动输入无权 URL 时保留 URL 并展示独立 403 页面。 */
  it('无权访问业务 URL 时展示 403', async () => {
    renderRoute('/console/capabilities')
    expect(await screen.findByRole('heading', { name: '无权访问' })).toBeInTheDocument()
    expect(screen.queryByText('能力页面')).not.toBeInTheDocument()
  })

  /** 返回按钮优先回到本次会话最近的有权限页面。 */
  it('从 403 返回仍有权限的上一页', async () => {
    const user = userEvent.setup()
    renderRoute('/console/projects')
    await screen.findByText('项目页面')
    await user.click(screen.getByRole('link', { name: '访问能力页面' }))
    await screen.findByRole('heading', { name: '无权访问' })

    await user.click(screen.getByRole('button', { name: '返回可访问页面' }))
    expect(await screen.findByText('项目页面')).toBeInTheDocument()
  })

  /** 上一页权限已撤销时不能返回形成 403 循环。 */
  it('上一页无权时返回第一个可访问页面', async () => {
    rememberedPath = '/console/projects'
    authState = authenticated({
      identity: { ...authenticated().identity!, permissions: ['ai:capability:read'] },
    })
    renderRoute('/console/projects')
    await screen.findByRole('heading', { name: '无权访问' })

    await userEvent.setup().click(screen.getByRole('button', { name: '返回可访问页面' }))
    expect(await screen.findByText('能力页面')).toBeInTheDocument()
  })

  /** 无角色用户的 403 返回最终落在 MCP Token 自助页面。 */
  it('无角色用户最终进入 MCP Token 页面', async () => {
    authState = authenticated({
      identity: { ...authenticated().identity!, roles: [], permissions: [] },
    })
    renderRoute('/console/projects')
    await screen.findByRole('heading', { name: '无权访问' })

    await userEvent.setup().click(screen.getByRole('button', { name: '返回可访问页面' }))
    expect(await screen.findByText('MCP Token 页面')).toBeInTheDocument()
  })

  /** 根路径默认落点必须复用与登录页相同的权限顺序。 */
  it('已登录根路径进入第一个有权限页面', async () => {
    authState = authenticated({
      identity: { ...authenticated().identity!, permissions: ['ai:scenario:read'] },
    })
    renderRoute('/')
    expect(await screen.findByText('场景页面')).toBeInTheDocument()
  })

  /** Task 5A 页面必须接入各自独立读权限，而不是共享笼统系统权限。 */
  it.each([
    ['/console/system-audit', 'system:audit:read', '系统审计页面'],
    ['/console/users', 'system:user:read', '用户页面'],
    ['/console/roles', 'system:role:read', '角色页面'],
    ['/console/permissions', 'system:permission:read', '权限目录页面'],
  ])('使用对应读权限保护 %s', async (path, permission, pageText) => {
    authState = authenticated({
      identity: { ...authenticated().identity!, permissions: [permission] },
    })

    renderRoute(path)

    expect(await screen.findByText(pageText)).toBeInTheDocument()
  })
})
