/**
 * MCP Server 同步状态列表，只呈现现有同步结果，不推断在线健康度。
 */
import type { DashboardMcpServerSummary } from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import { Link } from 'react-router'
import { Badge } from '@/shared/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'

/** MCP 同步状态列表属性。 */
export type McpSyncStatusListProps = {
  /** Server 同步摘要。 */
  items: DashboardMcpServerSummary[]
}

/** 渲染 MCP Server 同步状态。 */
export function McpSyncStatusList({ items }: McpSyncStatusListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>MCP Server 同步</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? <ServerEmpty /> : <ServerRows items={items} />}
      </CardContent>
    </Card>
  )
}

/** 渲染未配置 Server 状态。 */
function ServerEmpty() {
  return (
    <Empty className="min-h-64 border">
      <EmptyHeader>
        <EmptyTitle>暂无 MCP Server</EmptyTitle>
        <EmptyDescription>创建 Server 后将在这里显示同步结果。</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** 渲染 Server 状态列表。 */
function ServerRows({ items }: { items: DashboardMcpServerSummary[] }) {
  return (
    <div className="flex max-h-64 flex-col gap-2 overflow-auto">
      {items.map((item) => (
        <Link
          key={item.id}
          to="/console/mcp-servers"
          aria-label={`查看 ${item.name}`}
          className="flex min-h-14 items-center justify-between gap-3 border-b py-2 outline-none transition-colors last:border-b-0 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">{item.name}</div>
            <div className="truncate text-xs text-muted-foreground">{syncDetail(item)}</div>
          </div>
          <SyncBadge item={item} />
        </Link>
      ))}
    </div>
  )
}

/** 映射同步状态 Badge，禁用不视为故障。 */
function SyncBadge({ item }: { item: DashboardMcpServerSummary }) {
  if (item.status !== STATUS_ENABLE) {
    return <Badge variant="secondary">已禁用</Badge>
  }
  if (item.lastSyncStatus === 'FAILED') {
    return <Badge variant="destructive">同步失败</Badge>
  }
  if (!item.lastSyncStatus) {
    return <Badge variant="outline">待同步</Badge>
  }
  return <Badge variant="outline">正常</Badge>
}

/** 生成同步时间或安全错误摘要。 */
function syncDetail(item: DashboardMcpServerSummary) {
  if (item.lastSyncError) {
    return item.lastSyncError
  }
  return item.lastSyncTime ? `最近同步 ${item.lastSyncTime.replace('T', ' ').slice(0, 19)}` : item.key
}
