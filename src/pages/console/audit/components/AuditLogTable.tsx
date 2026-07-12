/**
 * Audit Log 只读表格。
 *
 * 列表只呈现定位问题所需的安全摘要，不渲染请求、响应正文或任何凭证字段。
 */
import type { AuditLog, AuditResultStatus } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/** Audit Log 表格属性。 */
export type AuditLogTableProps = {
  /** 当前页记录。 */
  items: AuditLog[]
  /** 打开指定审计详情。 */
  onView: (id: number) => void
}

/** 渲染当前页审计记录。 */
export function AuditLogTable({ items, onView }: AuditLogTableProps) {
  if (items.length === 0) {
    return (
      <Empty className="min-h-64 border">
        <EmptyHeader><EmptyTitle>暂无审计记录</EmptyTitle><EmptyDescription>调整筛选条件后重新查询。</EmptyDescription></EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>时间</TableHead><TableHead>工具</TableHead><TableHead>Project / Scenario</TableHead>
            <TableHead>来源</TableHead><TableHead>Token</TableHead><TableHead>耗时</TableHead>
            <TableHead>状态</TableHead><TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-nowrap text-xs">{formatDateTime(item.createTime)}</TableCell>
              <TableCell className="max-w-56 truncate font-medium" title={item.toolName}>{item.toolName}</TableCell>
              <TableCell>{item.projectKey || '-'} / {item.scenarioKey || '-'}</TableCell>
              <TableCell>{item.toolSource || '-'}</TableCell>
              <TableCell>{item.tokenDisplayName || '-'}</TableCell>
              <TableCell>{item.durationMs === undefined ? '-' : `${item.durationMs} ms`}</TableCell>
              <TableCell><AuditStatusBadge status={item.resultStatus} /></TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" aria-label={`查看审计 ${item.id}`} onClick={() => onView(item.id)}>详情</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** 渲染统一审计结果状态。 */
export function AuditStatusBadge({ status }: { status: AuditResultStatus }) {
  const variant = status === 'FAILED' ? 'destructive' : status === 'UNKNOWN' ? 'secondary' : 'outline'
  return <Badge variant={variant}>{status}</Badge>
}

/** 格式化秒级排障时间。 */
function formatDateTime(value: string) {
  return value.replace('T', ' ').slice(0, 19)
}
