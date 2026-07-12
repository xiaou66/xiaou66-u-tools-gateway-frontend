/**
 * Dashboard 页面测试，固定无数据口径、错误反馈和自动刷新生命周期。
 */
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getDashboardOverview } from '@/features/ai-config/api/dashboard'
import { DashboardPage } from './DashboardPage'

vi.mock('@/features/ai-config/api/dashboard', () => ({
  getDashboardOverview: vi.fn(),
}))

const mockedGetOverview = vi.mocked(getDashboardOverview)

/** 构造稳定的空流量概览，避免每个测试重复整份接口结构。 */
function emptyOverview() {
  return {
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

  /** 资源和 Server 指标必须提供到对应管理页面的快速入口。 */
  it('提供资源与 MCP Server 管理入口', async () => {
    mockedGetOverview.mockResolvedValue({
      ...emptyOverview(),
      resources: [{ type: 'PROJECT', available: 1, total: 1 }],
      mcpServers: [{ id: 1, key: 'context7', name: 'Context7', status: 1, lastSyncStatus: 'SUCCESS' }],
    })
    renderDashboard()

    expect(await screen.findByRole('link', { name: '查看 Project 管理' })).toHaveAttribute('href', '/console/projects')
    expect(screen.getByRole('link', { name: '查看 Context7' })).toHaveAttribute('href', '/console/mcp-servers')
  })
})
