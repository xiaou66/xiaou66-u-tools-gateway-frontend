/**
 * Capability 页面筛选工具栏。
 *
 * 该组件只承载能力配置页专属筛选条件，页面入口仍负责保存筛选状态并触发查询。
 */
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { CommonStatus, RiskLevel } from '@/features/ai-config/types'
import { RISK_LEVELS } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { RISK_LEVEL_LABELS } from './capabilityLabels'

/**
 * Capability 页面筛选工具栏属性。
 */
export type CapabilityToolbarProps = {
  /**
   * 搜索关键字。
   */
  keyword: string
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
  riskLevel,
  status,
  onKeywordChange,
  onRiskLevelChange,
  onStatusChange,
  onSearch,
}: CapabilityToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识或名称搜索" />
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
