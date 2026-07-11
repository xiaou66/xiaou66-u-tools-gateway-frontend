/**
 * MCP Tool 快照表格。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiMcpTool } from '@/features/ai-config/types'
import { riskLevelLabel } from '@/pages/console/capabilities/components/capabilityLabels'
import { Badge } from '@/shared/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

export type McpToolTableProps = {
  tools: AiMcpTool[]
}

/**
 * 渲染 MCP Tool 快照列表。
 */
export function McpToolTable({ tools }: McpToolTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>暴露名称</TableHead>
          <TableHead>原始名称</TableHead>
          <TableHead>风险</TableHead>
          <TableHead>同步状态</TableHead>
          <TableHead>启用状态</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tools.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="h-28 text-center text-sm text-muted-foreground">
              暂无工具快照。
            </TableCell>
          </TableRow>
        ) : (
          tools.map((tool) => (
            <TableRow key={tool.id}>
              <TableCell className="font-medium">{tool.exposedName}</TableCell>
              <TableCell>{tool.name}</TableCell>
              <TableCell>{riskLevelLabel(tool.riskLevel)}</TableCell>
              <TableCell>
                <Badge variant={tool.syncState === 'CURRENT' ? 'secondary' : 'outline'}>{tool.syncState}</Badge>
              </TableCell>
              <TableCell>
                <StatusBadge status={tool.status} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
