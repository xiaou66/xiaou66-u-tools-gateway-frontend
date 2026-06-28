/**
 * Skill 页面筛选工具栏。
 *
 * 该组件封装技能配置页专属筛选项，查询状态仍由页面入口统一维护。
 */
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { CommonStatus, SkillType } from '@/features/ai-config/types'
import { SKILL_TYPES } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { SKILL_TYPE_LABELS } from './skillLabels'

/**
 * Skill 页面筛选工具栏属性。
 */
export type SkillToolbarProps = {
  /**
   * 搜索关键字。
   */
  keyword: string
  /**
   * 技能类型筛选。
   */
  type?: SkillType
  /**
   * 状态筛选。
   */
  status?: CommonStatus
  /**
   * 搜索关键字变化回调。
   */
  onKeywordChange: (value: string) => void
  /**
   * 技能类型变化回调。
   */
  onTypeChange: (value?: SkillType) => void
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
 * 渲染技能配置页筛选工具栏。
 */
export function SkillToolbar({ keyword, type, status, onKeywordChange, onTypeChange, onStatusChange, onSearch }: SkillToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识或名称搜索" />
      <ResourceOptionSelect value={type} allLabel="全部类型" options={SKILL_TYPES} getLabel={(value) => SKILL_TYPE_LABELS[value]} onChange={onTypeChange} />
      <ResourceStatusSelect value={status} onChange={onStatusChange} />
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}
