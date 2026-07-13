/**
 * 无角色用户 MCP Token 自助页测试。
 *
 * 该文件只替换自有 Token API；任何额外 `fetch` 都代表页面越界调用后台管理
 * 接口，并会让测试失败。
 */
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMcpToken,
  deleteMcpToken,
  disableMcpToken,
  listMcpTokenCreateOptions,
  listMcpTokens,
} from '@/features/ai-config/api/mcpTokens'
import { PERMISSIONS } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import { ExpectedErrorBoundary } from '@/test/ExpectedErrorBoundary'
import { McpTokensPage } from './McpTokensPage'

const adminApiMocks = vi.hoisted(() => ({
  /** 全局 Token 分页 API mock。 */
  pageAllMcpTokens: vi.fn(),
  /** 全局 Token 禁用 API mock。 */
  disableAnyMcpToken: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/features/ai-config/api/mcpTokens', () => ({
  createMcpToken: vi.fn(),
  deleteMcpToken: vi.fn(),
  disableMcpToken: vi.fn(),
  disableAnyMcpToken: adminApiMocks.disableAnyMcpToken,
  listMcpTokenCreateOptions: vi.fn(),
  listMcpTokens: vi.fn(),
  pageAllMcpTokens: adminApiMocks.pageAllMcpTokens,
}))

const mockedUseAuth = vi.mocked(useAuth)
const mockedCreateMcpToken = vi.mocked(createMcpToken)
const mockedDeleteMcpToken = vi.mocked(deleteMcpToken)
const mockedDisableMcpToken = vi.mocked(disableMcpToken)
const mockedListCreateOptions = vi.mocked(listMcpTokenCreateOptions)
const mockedListTokens = vi.mocked(listMcpTokens)

/** 构造只识别指定权限的认证上下文。 */
function authValue(permissions: string[]) {
  return {
    identity: {
      token: null,
      user: { id: 1, username: 'admin', displayName: '管理员' },
      roles: [],
      permissions,
      mustChangePassword: false,
    },
    hasPermission: (code: string) => permissions.includes(code),
  } as unknown as ReturnType<typeof useAuth>
}

/** 后端只暴露创建 Token 所需的最小项目与内嵌场景字段。 */
const createOptions = [
  {
    id: 11,
    key: 'project-a',
    name: '项目甲',
    displayName: '项目甲展示名',
    scenarios: [
      { id: 101, key: 'scenario-a', name: '场景甲' },
    ],
  },
  {
    id: 22,
    key: 'project-b',
    name: '项目乙',
    displayName: '项目乙展示名',
    scenarios: [
      { id: 202, key: 'scenario-b', name: '场景乙' },
    ],
  },
]

/** 构造全局 Token 安全元数据。 */
function adminToken() {
  return {
    id: 91,
    userId: 7,
    name: '部署 Token',
    projectId: 11,
    scenarioId: 101,
    status: 1,
    expiresAt: '2026-08-01T00:00:00',
    lastUsedTime: '2026-07-13T10:00:00',
    lastUsedIp: '127.0.0.1',
    createTime: '2026-07-12T10:00:00',
  }
}

/** 构造可由测试精确控制完成顺序的 Promise。 */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve
    reject = promiseReject
  })
  return { promise, resolve, reject }
}

describe('McpTokensPage 无角色自助访问', () => {
  beforeEach(() => {
    mockedCreateMcpToken.mockReset()
    mockedDeleteMcpToken.mockResolvedValue(true)
    mockedDisableMcpToken.mockResolvedValue(true)
    mockedListTokens.mockResolvedValue([])
    mockedListCreateOptions.mockResolvedValue(createOptions)
    mockedUseAuth.mockReturnValue(authValue([]))
    adminApiMocks.pageAllMcpTokens.mockReset()
    adminApiMocks.pageAllMcpTokens.mockResolvedValue({ list: [], total: 0 })
    adminApiMocks.disableAnyMcpToken.mockReset()
    adminApiMocks.disableAnyMcpToken.mockResolvedValue(true)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('不允许请求后台管理接口')))
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      /** 测试环境无需计算分段控件布局。 */
      observe() {}
      /** 测试环境无需停止单个元素观察。 */
      unobserve() {}
      /** 测试环境无需释放真实浏览器观察器。 */
      disconnect() {}
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  /** 无角色用户只依赖自有接口即可加载并打开创建流程。 */
  it('不请求后台项目或场景接口', async () => {
    const user = userEvent.setup()
    render(<McpTokensPage />)

    expect(await screen.findByText('暂无 MCP Token。')).toBeInTheDocument()
    await waitFor(() => expect(mockedListCreateOptions).toHaveBeenCalledOnce())
    expect(fetch).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: '创建 Token' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('创建 MCP Token')
    expect(screen.getAllByRole('combobox')).toHaveLength(2)
  })

  /** 场景选择严格来自当前项目内嵌集合，切换项目会清除旧场景范围。 */
  it('项目变化时只展示对应项目场景', async () => {
    const user = userEvent.setup()
    render(<McpTokensPage />)
    await waitFor(() => expect(mockedListCreateOptions).toHaveBeenCalledOnce())
    await user.click(screen.getByRole('button', { name: '创建 Token' }))

    const [projectSelect] = screen.getAllByRole('combobox')
    await user.click(projectSelect)
    await user.click(await screen.findByRole('option', { name: '项目甲展示名' }))
    const [, scenarioSelect] = screen.getAllByRole('combobox')
    await user.click(scenarioSelect)
    expect(await screen.findByRole('option', { name: '场景甲' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '场景乙' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: '场景甲' }))

    await user.click(projectSelect)
    await user.click(await screen.findByRole('option', { name: '项目乙展示名' }))
    expect(scenarioSelect).toHaveTextContent('使用项目默认场景')
    await user.click(scenarioSelect)

    expect(await screen.findByRole('option', { name: '场景乙' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '场景甲' })).not.toBeInTheDocument()
  })

  /** 全局管理权限开放独立视图、服务端筛选分页和二次确认禁用。 */
  it('管理全部用户 Token 元数据并确认禁用', async () => {
    const actor = userEvent.setup()
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    adminApiMocks.pageAllMcpTokens.mockResolvedValue({
      list: [adminToken()],
      total: 21,
    })
    render(<McpTokensPage />)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
    expect(screen.getByText('部署 Token')).toBeInTheDocument()
    expect(screen.getByText('用户 #7')).toBeInTheDocument()

    await actor.type(screen.getByLabelText('用户 ID'), '7')
    await actor.click(screen.getByRole('combobox', { name: 'Token 状态' }))
    await actor.click(await screen.findByRole('option', { name: '已启用' }))
    await actor.click(screen.getByRole('button', { name: '查询全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenLastCalledWith({
      pageNo: 1,
      pageSize: 20,
      userId: 7,
      status: 1,
    }))
    await actor.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenLastCalledWith({
      pageNo: 2,
      pageSize: 20,
      userId: 7,
      status: 1,
    }))

    await actor.click(screen.getByRole('button', { name: '禁用部署 Token' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent('禁用后该 Token 将无法继续访问 MCP Gateway')
    await actor.click(within(dialog).getByRole('button', { name: '确认禁用' }))
    await waitFor(() => expect(adminApiMocks.disableAnyMcpToken).toHaveBeenCalledWith(91))
  })

  /** 空白用户 ID 表示移除筛选，并重新请求不含 userId 的第一页。 */
  it('用户 ID 空白时移除筛选', async () => {
    const actor = userEvent.setup()
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    render(<McpTokensPage />)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledOnce())
    await actor.type(screen.getByLabelText('用户 ID'), '   ')
    await actor.click(screen.getByRole('button', { name: '查询全部 Token' }))

    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledTimes(2))
    const request = adminApiMocks.pageAllMcpTokens.mock.lastCall?.[0]
    expect(request).toStrictEqual({ pageNo: 1, pageSize: 20 })
    expect(request).not.toHaveProperty('userId')
    expect(request).not.toHaveProperty('status')
    expect(screen.getByLabelText('用户 ID')).toHaveAttribute('aria-invalid', 'false')
  })

  /** 非法用户 ID 必须留在字段内提示，并且不触发新的服务端分页请求。 */
  it.each(['0', '-1', '1.5', 'NaN', '9007199254740992'])(
    '拒绝非法用户 ID：%s',
    async (input) => {
      const actor = userEvent.setup()
      mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
      render(<McpTokensPage />)

      await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))
      await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledOnce())
      await actor.type(screen.getByLabelText('用户 ID'), input)
      await actor.click(screen.getByRole('button', { name: '查询全部 Token' }))

      expect(screen.getByText('用户 ID 必须是有效的正整数')).toBeInTheDocument()
      const userIdInput = screen.getByLabelText('用户 ID')
      expect(userIdInput).toHaveAttribute('aria-invalid', 'true')
      expect(userIdInput.closest('[data-slot="field"]')).toHaveAttribute('data-invalid', 'true')
      expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledOnce()
    },
  )

  /** 旧分页成功响应不得覆盖后发筛选请求已经提交的新结果。 */
  it('仅最新分页成功响应可以更新列表', async () => {
    const initialPage = deferred<{ list: ReturnType<typeof adminToken>[], total: number }>()
    const filteredPage = deferred<{ list: ReturnType<typeof adminToken>[], total: number }>()
    adminApiMocks.pageAllMcpTokens.mockReset()
    adminApiMocks.pageAllMcpTokens
      .mockReturnValueOnce(initialPage.promise)
      .mockReturnValueOnce(filteredPage.promise)
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    const actor = userEvent.setup()
    render(<McpTokensPage />)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledOnce())
    await actor.type(screen.getByLabelText('用户 ID'), '7')
    await actor.click(screen.getByRole('button', { name: '查询全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledTimes(2))

    await act(async () => filteredPage.resolve({
      list: [{ ...adminToken(), id: 92, name: '筛选 Token' }],
      total: 1,
    }))
    expect(await screen.findByText('筛选 Token')).toBeInTheDocument()

    await act(async () => initialPage.resolve({
      list: [{ ...adminToken(), id: 90, name: '旧 Token' }],
      total: 1,
    }))
    expect(screen.getByText('筛选 Token')).toBeInTheDocument()
    expect(screen.queryByText('旧 Token')).not.toBeInTheDocument()
  })

  /** 旧分页失败不得覆盖后发筛选请求的成功状态。 */
  it('仅最新分页失败可以更新错误状态', async () => {
    const initialPage = deferred<{ list: ReturnType<typeof adminToken>[], total: number }>()
    const filteredPage = deferred<{ list: ReturnType<typeof adminToken>[], total: number }>()
    adminApiMocks.pageAllMcpTokens.mockReset()
    adminApiMocks.pageAllMcpTokens
      .mockReturnValueOnce(initialPage.promise)
      .mockReturnValueOnce(filteredPage.promise)
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    const actor = userEvent.setup()
    render(<McpTokensPage />)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledOnce())
    await actor.type(screen.getByLabelText('用户 ID'), '7')
    await actor.click(screen.getByRole('button', { name: '查询全部 Token' }))
    await waitFor(() => expect(adminApiMocks.pageAllMcpTokens).toHaveBeenCalledTimes(2))

    await act(async () => filteredPage.resolve({ list: [adminToken()], total: 1 }))
    expect(await screen.findByText('部署 Token')).toBeInTheDocument()

    await act(async () => initialPage.reject(new Error('旧分页请求失败')))
    expect(screen.queryByText('旧分页请求失败')).not.toBeInTheDocument()
    expect(screen.getByText('部署 Token')).toBeInTheDocument()
  })

  /** 当前分页的 Error 必须保留服务端原消息。 */
  it('全局 Token 分页 Error 展示原消息', async () => {
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    adminApiMocks.pageAllMcpTokens.mockRejectedValueOnce(new Error('分页服务不可用'))
    const actor = userEvent.setup()
    render(<McpTokensPage />)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))

    expect(await screen.findByText('分页服务不可用')).toBeInTheDocument()
  })

  /** 分页加载的非 Error 拒绝必须在组件渲染期交给真实错误边界。 */
  it('全局 Token 分页非 Error 异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    adminApiMocks.pageAllMcpTokens.mockRejectedValueOnce('invalid rejection')
    const actor = userEvent.setup()
    render(<ExpectedErrorBoundary><McpTokensPage /></ExpectedErrorBoundary>)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))

    expect(await screen.findByText('TypeError:全局 MCP Token API 边界收到非 Error 异常')).toBeInTheDocument()
    consoleError.mockRestore()
  })

  /** 禁用动作的非 Error 拒绝也必须转交错误边界，不能留在 void Promise。 */
  it('全局 Token 禁用非 Error 异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockedUseAuth.mockReturnValue(authValue([PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL]))
    adminApiMocks.pageAllMcpTokens.mockResolvedValue({ list: [adminToken()], total: 1 })
    adminApiMocks.disableAnyMcpToken.mockRejectedValueOnce('invalid rejection')
    const actor = userEvent.setup()
    render(<ExpectedErrorBoundary><McpTokensPage /></ExpectedErrorBoundary>)

    await actor.click(await screen.findByRole('radio', { name: '全部 Token' }))
    await actor.click(await screen.findByRole('button', { name: '禁用部署 Token' }))
    await actor.click(screen.getByRole('button', { name: '确认禁用' }))

    expect(await screen.findByText('TypeError:全局 MCP Token API 边界收到非 Error 异常')).toBeInTheDocument()
    consoleError.mockRestore()
  })

  /** 无管理权限时管理视图和请求均不存在，自有 Token 流程保持可用。 */
  it('无全局权限时不请求管理接口', async () => {
    render(<McpTokensPage />)

    expect(await screen.findByText('暂无 MCP Token。')).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: '全部 Token' })).not.toBeInTheDocument()
    expect(adminApiMocks.pageAllMcpTokens).not.toHaveBeenCalled()
  })
})
