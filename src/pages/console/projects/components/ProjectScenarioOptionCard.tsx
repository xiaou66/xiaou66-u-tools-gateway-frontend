/**
 * 项目绑定场景候选卡片。
 *
 * 卡片展示场景自身信息和当前勾选状态，不直接调用后端，确保业务展示和抽屉
 * 状态管理保持分离。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiScenario } from '@/features/ai-config/types'
import { Checkbox } from '@/shared/components/ui/checkbox'

/**
 * 项目场景候选卡片属性。
 */
export type ProjectScenarioOptionCardProps = {
  /**
   * 候选场景。
   */
  scenario: AiScenario
  /**
   * 当前是否已勾选。
   */
  checked: boolean
  /**
   * 勾选状态变化回调。
   */
  onCheckedChange: (checked: boolean) => void
}

/**
 * 渲染项目场景候选卡片。
 */
export function ProjectScenarioOptionCard({ scenario, checked, onCheckedChange }: ProjectScenarioOptionCardProps) {
  return (
    <label className="grid cursor-pointer grid-cols-[auto_1fr] gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/40">
      <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(Boolean(value))} />
      <span className="grid gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{scenario.name}</span>
          <span className="font-mono text-xs text-muted-foreground">{scenario.key}</span>
          <StatusBadge status={scenario.status} />
        </span>
        <span className="grid gap-1 text-xs text-muted-foreground md:grid-cols-2">
          <span>默认工作流：{scenario.defaultWorkflowKey || '-'}</span>
          <span>优先级：{scenario.priority || 0}</span>
        </span>
      </span>
    </label>
  )
}
