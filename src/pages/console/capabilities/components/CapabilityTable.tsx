/**
 * Capability 页面表格。
 *
 * 表格列和操作按钮与能力配置强绑定，因此保持为页面私有组件。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiCapability } from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { RISK_LEVEL_LABELS } from './capabilityLabels'

/**
 * Capability 页面表格属性。
 */
export type CapabilityTableProps = {
  /**
   * 分页数据。
   */
  data: PageResult<AiCapability>
  /** 当前身份可见的能力行级动作。 */
  actions: {
    /** 是否可编辑能力。 */
    update: boolean
    /** 是否可启用或禁用能力。 */
    updateStatus: boolean
    /** 是否可配置能力资源。 */
    assignResource: boolean
  }
  /**
   * 编辑能力回调。
   */
  onEdit: (capability: AiCapability) => void
  /**
   * 绑定能力资源回调。
   */
  onBindResources: (capability: AiCapability) => void
  /**
   * 启用或禁用能力回调。
   */
  onToggleStatus: (capability: AiCapability) => void
}

/**
 * 渲染能力配置页表格。
 */
export function CapabilityTable({ data, actions, onEdit, onBindResources, onToggleStatus }: CapabilityTableProps) {
  const showActions = actions.update || actions.updateStatus || actions.assignResource
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>能力标识</TableHead>
            <TableHead>能力名称</TableHead>
            <TableHead>风险等级</TableHead>
            <TableHead>状态</TableHead>
            {showActions && <TableHead className="text-right">操作</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={showActions ? 5 : 4} className="h-32 text-center text-sm text-muted-foreground">
                暂无能力，请先创建能力包。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((capability) => (
              <TableRow key={capability.id}>
                <TableCell className="font-medium">{capability.key}</TableCell>
                <TableCell>{capability.name}</TableCell>
                <TableCell>{RISK_LEVEL_LABELS[capability.riskLevel]}</TableCell>
                <TableCell>
                  <StatusBadge status={capability.status} />
                </TableCell>
                {showActions && <TableCell>
                  <div className="flex justify-end gap-2">
                    {actions.update && <Button variant="outline" size="sm" onClick={() => onEdit(capability)}>
                      编辑
                    </Button>}
                    {actions.assignResource && <Button variant="outline" size="sm" onClick={() => onBindResources(capability)}>
                      绑定资源
                    </Button>}
                    {actions.updateStatus && <Button variant="ghost" size="sm" onClick={() => onToggleStatus(capability)}>
                      {capability.status === STATUS_ENABLE ? '禁用' : '启用'}
                    </Button>}
                  </div>
                </TableCell>}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">共 {data.total} 条</p>
    </div>
  )
}
