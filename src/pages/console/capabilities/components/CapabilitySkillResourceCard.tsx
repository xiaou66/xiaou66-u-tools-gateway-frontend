/**
 * 能力资源抽屉中的 Skill 候选卡片。
 *
 * 该卡片只表达 InstalledSkill 资源在当前能力中的绑定状态，实时保存由父组件控制。
 */
import type { InstalledSkill } from '@/features/ai-config/types'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { cn } from '@/shared/lib/utils'
import { SKILL_ORIGIN_LABELS } from '../../skills/components/skillLabels'

/**
 * Skill 资源候选卡片属性。
 */
export type CapabilitySkillResourceCardProps = {
  /** InstalledSkill 候选资源。 */
  skill: InstalledSkill
  /** 当前 Skill 是否已绑定到能力。 */
  checked: boolean
  /** 当前卡片是否正在保存绑定变化。 */
  loading: boolean
  /** 勾选状态变化回调。 */
  onCheckedChange: (checked: boolean) => void
}

/**
 * 渲染 Skill 资源候选卡片。
 */
export function CapabilitySkillResourceCard({ skill, checked, loading, onCheckedChange }: CapabilitySkillResourceCardProps) {
  const toggleChecked = () => {
    if (loading) {
      return
    }
    onCheckedChange(!checked)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={cn(
        'flex cursor-pointer gap-3 rounded-lg border bg-card p-4 transition-colors',
        checked ? 'border-primary/60 bg-primary/5' : 'border-border hover:bg-accent/40',
        loading && 'cursor-wait opacity-70',
      )}
      onClick={toggleChecked}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          toggleChecked()
        }
      }}
    >
      <div className="pt-1">
        <Checkbox
          checked={checked}
          disabled={loading}
          onClick={(event) => event.stopPropagation()}
          onCheckedChange={(value) => onCheckedChange(value === true)}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium leading-6">{skill.name}</div>
            <div className="truncate font-mono text-xs text-muted-foreground">{skill.skillKey}</div>
          </div>
          <div className="shrink-0">
            <StatusBadge status={skill.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-md bg-muted px-2 py-1">{SKILL_ORIGIN_LABELS[skill.originType]}</span>
          <span className="rounded-md bg-muted px-2 py-1">Snapshot {skill.snapshotId || '-'}</span>
          <span className="rounded-md bg-muted px-2 py-1">{skill.updateStatus || 'CURRENT'}</span>
        </div>
      </div>
    </div>
  )
}
