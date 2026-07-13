/**
 * Dashboard 页面测试，固定无数据口径、错误反馈和自动刷新生命周期。
 */
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getDashboardOverview } from '@/features/ai-config/api/dashboard'
import { useAuth } from '@/features/auth/useAuth'
import { DashboardPage } from './DashboardPage'

vi.mock('@/features/ai-config/api/dashboard', () => ({
  getDashboardOverview: vi.fn(),
}))
vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))

const mockedGetOverview = vi.mocked(getDashboardOverview)
const mockedUseAuth = vi.mocked(useAuth)

/** 构造稳定的空流量概览，避免每个测试重复整份接口结构。 */
function emptyOverview() {
  return {
    users: { enabled: 3, total: 5 },
    resources: [],
    callSummary: {
      total: 0,
      success: 0,
      failed: 0,
      unknown: 0,
      builtin: 0,
      externalMcp: 0,
      successRate: null,
    },
    dailyTrend: [
      { date: '2026-07-06', total: 0, failed: 0 },
      { date: '2026-07-07', total: 0, failed: 0 },
      { date: '2026-07-08', total: 0, failed: 0 },
      { date: '2026-07-09', total: 0, failed: 0 },
      { date: '2026-07-10', total: 0, failed: 0 },
      { date: '2026-07-11', total: 0, failed: 0 },
      { date: '2026-07-12', total: 0, failed: 0 },
    ],
    recentCalls: [],
    recentFailures: [],
    mcpServers: [],
    generatedAt: '2026-07-12T12:00:00',
  }
}

/** 使用路由上下文渲染包含深链按钮的 Dashboard。 */
function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    mockedGetOverview.mockResolvedValue(emptyOverview())
    mockedUseAuth.mockReturnValue({ hasPermission: () => true } as unknown as ReturnType<typeof useAuth>)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  /** 无调用时不能显示误导性的 100% 成功率。 */
  it('无调用时显示暂无数据', async () => {
    renderDashboard()

    expect(await screen.findByText('暂无数据')).toBeInTheDocument()
    expect(screen.queryByText('100%')).not.toBeInTheDocument()
  })

  /** API 失败时保留明确错误，而不是把失败响应渲染成空数据。 */
  it('加载失败时展示错误信息', async () => {
    mockedGetOverview.mockRejectedValue(new Error('运行概览不可用'))

    renderDashboard()

    expect(await screen.findByText('运行概览不可用')).toBeInTheDocument()
  })

  /** 定时刷新必须随页面卸载停止，避免隐藏页面继续请求。 */
  it('每 30 秒刷新且卸载后停止', async () => {
    vi.useFakeTimers()
    const view = renderDashboard()
    await act(async () => Promise.resolve())
    expect(mockedGetOverview).toHaveBeenCalledTimes(1)

    await act(async () => vi.advanceTimersByTimeAsync(30_000))
    expect(mockedGetOverview).toHaveBeenCalledTimes(2)

    view.unmount()
    await act(async () => vi.advanceTimersByTimeAsync(30_000))
    expect(mockedGetOverview).toHaveBeenCalledTimes(2)
  })

  /** 业务资源使用中文标签，用户指定的技术名词保持原文。 */
  it('展示中文业务标签并保留指定技术名词', async () => {
    mockedGetOverview.mockResolvedValue({
      ...emptyOverview(),
      resources: [
        { type: 'PROJECT', available: 1, total: 1 },
        { type: 'SCENARIO', available: 1, total: 1 },
        { type: 'SKILL', available: 1, total: 1 },
        { type: 'CAPABILITY', available: 1, total: 1 },
        { type: 'MCP_SERVER', available: 1, total: 1 },
        { type: 'MCP_TOKEN', available: 1, total: 1 },
      ],
      recentCalls: [{
        id: 1,
        createTime: '2026-07-12T12:00:00',
        projectKey: 'u-tools',
        toolName: 'list_projects',
        resultStatus: 'SUCCESS',
      }],
      mcpServers: [{ id: 1, key: 'context7', name: 'Context7', status: 1, lastSyncStatus: 'SUCCESS' }],
    })
    renderDashboard()

    expect(await screen.findByRole('link', { name: '查看项目管理' })).toHaveAttribute('href', '/console/projects')
    expect(screen.getByRole('link', { name: '查看场景管理' })).toHaveAttribute('href', '/console/scenarios')
    expect(screen.getByRole('link', { name: '查看能力管理' })).toHaveAttribute('href', '/console/capabilities')
    expect(screen.getByRole('link', { name: '查看 Skill 管理' })).toHaveAttribute('href', '/console/skills')
    expect(screen.getByRole('link', { name: '查看 MCP Server 管理' })).toHaveAttribute('href', '/console/mcp-servers')
    expect(screen.getByRole('link', { name: '查看有效 Token 管理' })).toHaveAttribute('href', '/console/mcp-tokens')
    expect(screen.getByRole('columnheader', { name: '项目' })).toBeInTheDocument()
    expect(screen.queryByText('SUCCESS')).not.toBeInTheDocument()
    expect(screen.getAllByText('成功')).not.toHaveLength(0)
    expect(screen.getByRole('link', { name: '查看 Context7' })).toHaveAttribute('href', '/console/mcp-servers')
  })

  /** 用户指标使用启用数作为主值，并在有权限时提供用户管理入口。 */
  it('展示用户启用数和总数并按权限生成链接', async () => {
    renderDashboard()

    const userLink = await screen.findByRole('link', { name: '查看用户管理' })
    expect(userLink).toHaveAttribute('href', '/console/users')
    expect(userLink).toHaveTextContent('用户')
    expect(userLink).toHaveTextContent('3')
    expect(userLink).toHaveTextContent('总计 5')
  })

  /** 无用户读权限仍展示统计，但不得提供可绕过导航过滤的链接。 */
  it('无用户读权限时展示用户指标但不生成链接', async () => {
    mockedUseAuth.mockReturnValue({ hasPermission: () => false } as unknown as ReturnType<typeof useAuth>)
    renderDashboard()

    expect(await screen.findByText('用户')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('总计 5')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '查看用户管理' })).not.toBeInTheDocument()
  })
})
