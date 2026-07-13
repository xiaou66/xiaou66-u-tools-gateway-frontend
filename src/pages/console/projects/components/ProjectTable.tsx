/**
 * Project 页面表格。
 *
 * 表格包含项目专属的绑定场景入口，因此保持为页面私有组件。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiProject } from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/**
 * Project 页面表格属性。
 */
export type ProjectTableProps = {
  /**
   * 分页数据。
   */
  data: PageResult<AiProject>
  /** 当前身份可见的项目行级动作。 */
  actions: {
    /** 是否可编辑项目。 */
    update: boolean
    /** 是否可启用或禁用项目。 */
    updateStatus: boolean
    /** 是否可配置项目场景。 */
    assignScenario: boolean
  }
  /**
   * 编辑项目回调。
   */
  onEdit: (project: AiProject) => void
  /**
   * 打开绑定场景弹窗回调。
   */
  onBind: (project: AiProject) => void
  /**
   * 启用或禁用项目回调。
   */
  onToggleStatus: (project: AiProject) => void
}

/**
 * 渲染项目配置页表格。
 */
export function ProjectTable({ data, actions, onEdit, onBind, onToggleStatus }: ProjectTableProps) {
  const showActions = actions.update || actions.updateStatus || actions.assignScenario
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>项目标识</TableHead>
            <TableHead>项目名称</TableHead>
            <TableHead>展示名称</TableHead>
            <TableHead>默认场景标识</TableHead>
            <TableHead>状态</TableHead>
            {showActions && <TableHead className="text-right">操作</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={showActions ? 6 : 5} className="h-32 text-center text-sm text-muted-foreground">
                暂无项目，请先创建项目配置。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="font-medium">{project.key}</TableCell>
                <TableCell>{project.name}</TableCell>
                <TableCell>{project.displayName || '-'}</TableCell>
                <TableCell>{project.defaultScenarioKey || '-'}</TableCell>
                <TableCell>
                  <StatusBadge status={project.status} />
                </TableCell>
                {showActions && <TableCell>
                  <div className="flex justify-end gap-2">
                    {actions.update && <Button variant="outline" size="sm" onClick={() => onEdit(project)}>
                      编辑
                    </Button>}
                    {actions.assignScenario && <Button variant="outline" size="sm" onClick={() => onBind(project)}>
                      绑定场景
                    </Button>}
                    {actions.updateStatus && <Button variant="ghost" size="sm" onClick={() => onToggleStatus(project)}>
                      {project.status === STATUS_ENABLE ? '禁用' : '启用'}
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
