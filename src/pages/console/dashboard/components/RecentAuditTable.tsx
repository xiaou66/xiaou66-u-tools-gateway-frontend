/**
 * Dashboard 最近审计表，提供到 Audit Log 详情的稳定深链。
 */
import { ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import type { DashboardRecentAudit } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/** 最近审计表属性。 */
export type RecentAuditTableProps = {
  /** 面板标题。 */
  title: string
  /** 审计摘要。 */
  items: DashboardRecentAudit[]
}

/** 渲染最近审计列表。 */
export function RecentAuditTable({ title, items }: RecentAuditTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {items.length === 0 ? <AuditEmpty /> : <AuditRows items={items} />}
      </CardContent>
    </Card>
  )
}

/** 渲染无审计记录状态。 */
function AuditEmpty() {
  return (
    <Empty className="min-h-44 border">
      <EmptyHeader>
        <EmptyTitle>暂无记录</EmptyTitle>
        <EmptyDescription>当前时间窗口没有匹配的调用。</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** 渲染审计表格行。 */
function AuditRows({ items }: { items: DashboardRecentAudit[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>时间</TableHead>
          <TableHead>工具</TableHead>
          <TableHead>项目</TableHead>
          <TableHead>状态</TableHead>
          <TableHead className="text-right">详情</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="whitespace-nowrap text-xs">{formatDateTime(item.createTime)}</TableCell>
            <TableCell className="max-w-48 truncate font-medium" title={item.toolName}>{item.toolName}</TableCell>
            <TableCell>{item.projectKey || '-'}</TableCell>
            <TableCell><ResultBadge status={item.resultStatus} /></TableCell>
            <TableCell className="text-right">
              <Button asChild variant="ghost" size="icon-sm">
                <Link to={`/console/audit-logs?auditId=${item.id}`} aria-label="查看详情">
                  <ExternalLink />
                </Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** 将结果状态映射到统一 Badge。 */
function ResultBadge({ status }: { status: DashboardRecentAudit['resultStatus'] }) {
  const variant = status === 'FAILED' ? 'destructive' : status === 'UNKNOWN' ? 'secondary' : 'outline'
  const label = status === 'FAILED' ? '失败' : status === 'UNKNOWN' ? '结果未知' : '成功'
  return <Badge variant={variant}>{label}</Badge>
}

/** 格式化管理台时间，保留秒级排障精度。 */
function formatDateTime(value: string) {
  return value.replace('T', ' ').slice(0, 19)
}
