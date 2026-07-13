/**
 * Gateway 运行概览页面。
 *
 * 页面一次读取同一时间点的聚合数据，并通过受控轮询为内部管理员提供稳定的
 * 资源规模、调用质量、最近异常和 MCP 同步状态。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { getDashboardOverview } from '@/features/ai-config/api/dashboard'
import type { DashboardOverview } from '@/features/ai-config/types'
import { useAuth } from '@/features/auth/useAuth'
import { PERMISSIONS } from '@/features/auth/permissions'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { CallTrendChart } from './components/CallTrendChart'
import { McpSyncStatusList } from './components/McpSyncStatusList'
import { OverviewMetricGrid } from './components/OverviewMetricGrid'
import { RecentAuditTable } from './components/RecentAuditTable'

const REFRESH_INTERVAL_MS = 30_000

/** 渲染 Gateway 运行概览。 */
export function DashboardPage() {
  const { hasPermission } = useAuth()
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const requestRunning = useRef(false)

  /** 加载概览并阻止自动刷新与手动刷新并发。 */
  const loadOverview = useCallback(async () => {
    if (requestRunning.current) {
      return
    }
    requestRunning.current = true
    setRefreshing(true)
    setError('')
    try {
      setOverview(await getDashboardOverview())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '加载运行概览失败')
    } finally {
      requestRunning.current = false
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void loadOverview()
    const timer = window.setInterval(() => void loadOverview(), REFRESH_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [loadOverview])

  return (
    <section className="flex min-h-svh flex-col gap-5 p-6">
      <DashboardHeader refreshing={refreshing} onRefresh={loadOverview} />
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {!overview ? <DashboardSkeleton /> : (
        <DashboardContent overview={overview} canReadUsers={hasPermission(PERMISSIONS.SYSTEM_USER_READ)} />
      )}
    </section>
  )
}

/** 渲染页面标题与刷新命令。 */
function DashboardHeader({ refreshing, onRefresh }: { refreshing: boolean; onRefresh: () => Promise<void> }) {
  return (
    <header className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-normal">运行概览</h1>
        <p className="text-sm text-muted-foreground">资源、调用质量与 MCP 同步状态</p>
      </div>
      <Button variant="outline" disabled={refreshing} onClick={() => void onRefresh()}>
        <RefreshCw data-icon="inline-start" className={refreshing ? 'animate-spin' : undefined} />
        刷新
      </Button>
    </header>
  )
}

/** 渲染首屏骨架并保持后续内容尺寸稳定。 */
function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-label="加载运行概览">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-6">
        {Array.from({ length: 11 }, (_, index) => <Skeleton key={index} className="h-28 rounded-lg" />)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <Skeleton className="h-80 rounded-lg" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </div>
  )
}

/** 渲染已加载的 Dashboard 数据区。 */
function DashboardContent({ overview, canReadUsers }: { overview: DashboardOverview; canReadUsers: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <OverviewMetricGrid users={overview.users} resources={overview.resources} calls={overview.callSummary} canReadUsers={canReadUsers} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <CallTrendChart data={overview.dailyTrend} />
        <McpSyncStatusList items={overview.mcpServers} />
      </div>
      <div className="grid gap-4 2xl:grid-cols-2">
        <RecentAuditTable title="最近调用" items={overview.recentCalls} />
        <RecentAuditTable title="最近异常" items={overview.recentFailures} />
      </div>
    </div>
  )
}
