/**
 * 运行态 Skill 面板。
 *
 * 面板展示已经安装并可下发给 Runtime 的 Skill，目录编辑器入口先在这里暴露，
 * 后续接入文件树和 Monaco 后复用同一个入口。
 */
import { Code2, RotateCcw } from 'lucide-react'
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
  /** 编辑目录入口回调。 */
  onEditDirectory: (skill: InstalledSkill) => void
  /** 回退回调。 */
  onRollback: (skill: InstalledSkill) => void
}

/**
 * 渲染运行态 Skill 面板。
 */
export function InstalledSkillPanel({ skills, loading, onEditDirectory, onRollback }: InstalledSkillPanelProps) {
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
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {skills.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-32 text-center text-sm text-muted-foreground">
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
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEditDirectory(skill)}>
                      <Code2 data-icon="inline-start" />
                      编辑目录
                    </Button>
                    <Button variant="ghost" size="sm" disabled={!skill.previousSnapshotId} onClick={() => onRollback(skill)}>
                      <RotateCcw data-icon="inline-start" />
                      回退
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">目录编辑入口已预留；SYNCED 保存为 override，CUSTOM 保存为 draft 后发布。</p>
    </div>
  )
}
