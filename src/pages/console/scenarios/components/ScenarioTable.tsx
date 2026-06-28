/**
 * Scenario 页面表格。
 *
 * 表格包含场景专属的绑定能力入口，因此保持为页面私有组件。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiScenario } from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/**
 * Scenario 页面表格属性。
 */
export type ScenarioTableProps = {
  /**
   * 分页数据。
   */
  data: PageResult<AiScenario>
  /**
   * 编辑场景回调。
   */
  onEdit: (scenario: AiScenario) => void
  /**
   * 打开绑定能力弹窗回调。
   */
  onBind: (scenario: AiScenario) => void
  /**
   * 启用或禁用场景回调。
   */
  onToggleStatus: (scenario: AiScenario) => void
}

/**
 * 渲染场景配置页表格。
 */
export function ScenarioTable({ data, onEdit, onBind, onToggleStatus }: ScenarioTableProps) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>场景标识</TableHead>
            <TableHead>场景名称</TableHead>
            <TableHead>默认工作流标识</TableHead>
            <TableHead>优先级</TableHead>
            <TableHead>状态</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-32 text-center text-sm text-muted-foreground">
                暂无场景，请先创建任务场景。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((scenario) => (
              <TableRow key={scenario.id}>
                <TableCell className="font-medium">{scenario.key}</TableCell>
                <TableCell>{scenario.name}</TableCell>
                <TableCell>{scenario.defaultWorkflowKey || '-'}</TableCell>
                <TableCell>{scenario.priority || 0}</TableCell>
                <TableCell>
                  <StatusBadge status={scenario.status} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(scenario)}>
                      编辑
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onBind(scenario)}>
                      绑定能力
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onToggleStatus(scenario)}>
                      {scenario.status === STATUS_ENABLE ? '禁用' : '启用'}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">共 {data.total} 条</p>
    </div>
  )
}
