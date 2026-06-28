/**
 * 能力资源抽屉中的 Skill 候选卡片。
 *
 * 该卡片只表达 Skill 资源在当前能力中的绑定状态，实时保存由父组件控制。
 */
import type { AiSkill } from '@/features/ai-config/types'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { CONTENT_FORMAT_LABELS, SKILL_TYPE_LABELS } from '../../skills/components/skillLabels'

/**
 * Skill 资源候选卡片属性。
 */
export type CapabilitySkillResourceCardProps = {
  /** Skill 候选资源。 */
  skill: AiSkill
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
  return (
    <div className="flex items-start gap-3 border-b border-border px-4 py-3">
      <Checkbox checked={checked} disabled={loading} onCheckedChange={(value) => onCheckedChange(value === true)} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{skill.name}</span>
          <span className="text-xs text-muted-foreground">{skill.key}</span>
          <StatusBadge status={skill.status} />
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span>{SKILL_TYPE_LABELS[skill.type]}</span>
          <span>{skill.version}</span>
          <span>{CONTENT_FORMAT_LABELS[skill.contentFormat]}</span>
        </div>
      </div>
    </div>
  )
}
