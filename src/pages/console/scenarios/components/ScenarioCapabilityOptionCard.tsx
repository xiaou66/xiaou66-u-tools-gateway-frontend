/**
 * 场景绑定能力候选卡片。
 *
 * 卡片展示能力包元信息、风险等级和关系 priority。priority 只在能力被勾选时可编辑，
 * 因为未绑定能力没有场景内排序语义。
 */
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiCapability } from '@/features/ai-config/types'
import { riskLevelLabel } from '@/pages/console/capabilities/components/capabilityLabels'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'

/**
 * 场景能力候选卡片属性。
 */
export type ScenarioCapabilityOptionCardProps = {
  /**
   * 候选能力。
   */
  capability: AiCapability
  /**
   * 当前是否已勾选。
   */
  checked: boolean
  /**
   * 场景内能力排序优先级。
   */
  priority: number
  /**
   * 当前卡片是否正在保存关系变化。
   */
  loading: boolean
  /**
   * 勾选状态变化回调。
   */
  onCheckedChange: (checked: boolean) => void
  /**
   * 优先级变化回调。
   */
  onPriorityChange: (priority: number) => void
}

/**
 * 渲染场景能力候选卡片。
 */
export function ScenarioCapabilityOptionCard({
  capability,
  checked,
  priority,
  loading,
  onCheckedChange,
  onPriorityChange,
}: ScenarioCapabilityOptionCardProps) {
  return (
    <div className="grid gap-3 rounded-lg border border-border p-3">
      <label className="grid cursor-pointer grid-cols-[auto_1fr] gap-3">
        <Checkbox checked={checked} disabled={loading} onCheckedChange={(value) => onCheckedChange(Boolean(value))} />
        <span className="grid gap-2">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{capability.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{capability.key}</span>
            <StatusBadge status={capability.status} />
          </span>
          <span className="grid gap-1 text-xs text-muted-foreground md:grid-cols-2">
            <span>风险：{riskLevelLabel(capability.riskLevel)}</span>
            <span>能力包资源通过能力配置页维护</span>
          </span>
          {capability.description && <span className="text-xs text-muted-foreground">{capability.description}</span>}
        </span>
      </label>
      {checked && (
        <label className="grid gap-1 pl-7 text-xs text-muted-foreground">
          优先级
          <Input
            className="h-7 w-28"
            type="number"
            value={priority}
            disabled={loading}
            onChange={(event) => onPriorityChange(Number(event.target.value || 0))}
          />
        </label>
      )}
    </div>
  )
}
