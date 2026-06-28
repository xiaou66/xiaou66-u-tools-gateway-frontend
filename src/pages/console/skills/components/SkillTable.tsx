/**
 * Skill 页面表格。
 *
 * 表格列与技能内容管理强绑定，保持为 Skill 页面私有组件。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiSkill } from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { CONTENT_FORMAT_LABELS, SKILL_TYPE_LABELS } from './skillLabels'

/**
 * Skill 页面表格属性。
 */
export type SkillTableProps = {
  /**
   * 分页数据。
   */
  data: PageResult<AiSkill>
  /**
   * 编辑技能回调。
   */
  onEdit: (skill: AiSkill) => void
  /**
   * 启用或禁用技能回调。
   */
  onToggleStatus: (skill: AiSkill) => void
}

/**
 * 渲染技能配置页表格。
 */
export function SkillTable({ data, onEdit, onToggleStatus }: SkillTableProps) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>技能标识</TableHead>
            <TableHead>技能名称</TableHead>
            <TableHead>类型</TableHead>
            <TableHead>版本</TableHead>
            <TableHead>内容格式</TableHead>
            <TableHead>状态</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                暂无技能，请先创建内容配置。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((skill) => (
              <TableRow key={skill.id}>
                <TableCell className="font-medium">{skill.key}</TableCell>
                <TableCell>{skill.name}</TableCell>
                <TableCell>{SKILL_TYPE_LABELS[skill.type]}</TableCell>
                <TableCell>{skill.version}</TableCell>
                <TableCell>{CONTENT_FORMAT_LABELS[skill.contentFormat]}</TableCell>
                <TableCell>
                  <StatusBadge status={skill.status} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(skill)}>
                      编辑
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onToggleStatus(skill)}>
                      {skill.status === STATUS_ENABLE ? '禁用' : '启用'}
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
