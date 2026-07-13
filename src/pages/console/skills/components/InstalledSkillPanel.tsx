/**
 * 运行态 Skill 面板。
 *
 * 面板展示已经安装并可下发给 Runtime 的 Skill，并按来源类型与独立权限码
 * 裁剪编辑、发布和回滚动作。
 */
import { Code2, RotateCcw, Upload } from 'lucide-react'
import type { InstalledSkill } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { SKILL_ORIGIN_LABELS, SKILL_SOURCE_STATUS_LABELS } from './skillLabels'

/**
 * 运行态 Skill 面板属性。
 */
export type InstalledSkillPanelProps = {
  /** 运行态 Skill 列表。 */
  skills: InstalledSkill[]
  /** 是否正在加载。 */
  loading: boolean
  /** 当前身份可见的运行态 Skill 动作。 */
  actions: {
    /** 是否可编辑 Skill 文件。 */
    edit: boolean
    /** 是否可回滚运行态 Skill。 */
    rollback: boolean
    /** 是否可发布 CUSTOM Skill 草稿。 */
    publish: boolean
  }
  /** 编辑目录入口回调。 */
  onEditDirectory: (skill: InstalledSkill) => void
  /** 回退回调。 */
  onRollback: (skill: InstalledSkill) => void
  /** 打开 CUSTOM 草稿发布确认。 */
  onPublish: (skill: InstalledSkill) => void
}

/**
 * 渲染运行态 Skill 面板。
 */
export function InstalledSkillPanel({ skills, loading, actions, onEditDirectory, onRollback, onPublish }: InstalledSkillPanelProps) {
  const showActions = actions.edit || actions.rollback || actions.publish
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>运行态 Skill</TableHead>
            <TableHead>来源</TableHead>
            <TableHead>Snapshot</TableHead>
            <TableHead>本地状态</TableHead>
            <TableHead>远端状态</TableHead>
            {showActions && <TableHead className="text-right">操作</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {skills.length === 0 ? (
            <TableRow>
              <TableCell colSpan={showActions ? 6 : 5} className="h-32 text-center text-sm text-muted-foreground">
                {loading ? '正在加载运行态 Skills...' : '暂无运行态 Skill。导入 Source 后需要安装 Entry 才会出现在这里。'}
              </TableCell>
            </TableRow>
          ) : (
            skills.map((skill) => (
              <TableRow key={skill.id}>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{skill.name}</span>
                    <span className="text-xs text-muted-foreground">{skill.skillKey}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{SKILL_ORIGIN_LABELS[skill.originType]}</Badge>
                </TableCell>
                <TableCell>{skill.snapshotId || '-'}</TableCell>
                <TableCell>{skill.localStatus || 'CURRENT'}</TableCell>
                <TableCell>{skill.updateStatus ? SKILL_SOURCE_STATUS_LABELS[skill.updateStatus] : '最新'}</TableCell>
                {showActions && <TableCell>
                  <div className="flex justify-end gap-2">
                    {actions.edit && <Button variant="outline" size="sm" onClick={() => onEditDirectory(skill)}>
                      <Code2 data-icon="inline-start" />
                      编辑目录
                    </Button>}
                    {actions.rollback && <Button variant="ghost" size="sm" disabled={!skill.previousSnapshotId} onClick={() => onRollback(skill)}>
                      <RotateCcw data-icon="inline-start" />
                      回退
                    </Button>}
                    {actions.publish && skill.originType === 'CUSTOM' && <Button variant="outline" size="sm" onClick={() => onPublish(skill)}>
                      <Upload data-icon="inline-start" />
                      发布草稿
                    </Button>}
                  </div>
                </TableCell>}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">CUSTOM Skill 可发布草稿切换运行态快照；SYNCED Skill 不提供草稿发布。</p>
    </div>
  )
}
