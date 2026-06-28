/**
 * 资源状态筛选下拉。
 *
 * ai-config 资源页统一使用 CommonStatus 表示启用和禁用。该组件把 Select
 * 的字符串值转换封装在业务域组件内，避免各页面重复维护 parseStatus。
 */
import type { CommonStatus } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

const ALL_STATUS = 'all'

/**
 * 资源状态筛选下拉属性。
 */
export type ResourceStatusSelectProps = {
  /**
   * 当前状态筛选值。undefined 表示全部状态。
   */
  value?: CommonStatus
  /**
   * 状态变化回调。选择全部时返回 undefined。
   */
  onChange: (value?: CommonStatus) => void
}

/**
 * 渲染资源配置页统一状态筛选。
 */
export function ResourceStatusSelect({ value, onChange }: ResourceStatusSelectProps) {
  return (
    <Select value={value === undefined ? ALL_STATUS : String(value)} onValueChange={(nextValue) => onChange(parseStatus(nextValue))}>
      <SelectTrigger className="w-full md:w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value={ALL_STATUS}>全部状态</SelectItem>
          <SelectItem value={String(STATUS_ENABLE)}>启用</SelectItem>
          <SelectItem value={String(STATUS_DISABLE)}>禁用</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

/**
 * 将 Select 字符串值转换为业务状态。
 */
function parseStatus(value: string): CommonStatus | undefined {
  if (value === String(STATUS_ENABLE)) {
    return STATUS_ENABLE
  }
  if (value === String(STATUS_DISABLE)) {
    return STATUS_DISABLE
  }
  return undefined
}
