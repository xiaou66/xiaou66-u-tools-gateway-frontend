/**
 * Capability 页面筛选工具栏。
 *
 * 该组件只承载能力配置页专属筛选条件，页面入口仍负责保存筛选状态并触发查询。
 */
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { CapabilityType, CommonStatus, RiskLevel } from '@/features/ai-config/types'
import { CAPABILITY_TYPES, RISK_LEVELS } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { CAPABILITY_TYPE_LABELS, RISK_LEVEL_LABELS } from './capabilityLabels'

/**
 * Capability 页面筛选工具栏属性。
 */
export type CapabilityToolbarProps = {
  /**
   * 搜索关键字。
   */
  keyword: string
  /**
   * 能力类型筛选。
   */
  type?: CapabilityType
  /**
   * 风险等级筛选。
   */
  riskLevel?: RiskLevel
  /**
   * 状态筛选。
   */
  status?: CommonStatus
  /**
   * 搜索关键字变化回调。
   */
  onKeywordChange: (value: string) => void
  /**
   * 能力类型变化回调。
   */
  onTypeChange: (value?: CapabilityType) => void
  /**
   * 风险等级变化回调。
   */
  onRiskLevelChange: (value?: RiskLevel) => void
  /**
   * 状态变化回调。
   */
  onStatusChange: (value?: CommonStatus) => void
  /**
   * 查询动作回调。
   */
  onSearch: () => void
}

/**
 * 渲染能力配置页筛选工具栏。
 */
export function CapabilityToolbar({
  keyword,
  type,
  riskLevel,
  status,
  onKeywordChange,
  onTypeChange,
  onRiskLevelChange,
  onStatusChange,
  onSearch,
}: CapabilityToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识或名称搜索" />
      <ResourceOptionSelect
        value={type}
        allLabel="全部类型"
        options={CAPABILITY_TYPES}
        getLabel={(value) => CAPABILITY_TYPE_LABELS[value]}
        onChange={onTypeChange}
      />
      <ResourceOptionSelect
        value={riskLevel}
        allLabel="全部风险"
        options={RISK_LEVELS}
        getLabel={(value) => RISK_LEVEL_LABELS[value]}
        onChange={onRiskLevelChange}
      />
      <ResourceStatusSelect value={status} onChange={onStatusChange} />
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}
