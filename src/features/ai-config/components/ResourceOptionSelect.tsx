/**
 * 资源配置页选项下拉。
 *
 * 该组件封装 ai-config 资源页中反复出现的“全部 + 枚举值”下拉模式。
 * 它保留泛型类型，避免调用页面在普通筛选字段中丢失字符串字面量类型。
 */
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

const ALL_VALUE = 'all'

/**
 * 资源配置页选项下拉属性。
 */
export type ResourceOptionSelectProps<T extends string> = {
  /**
   * 当前选中值。undefined 表示全部。
   */
  value?: T
  /**
   * 可选枚举值列表。
   */
  options: readonly T[]
  /**
   * 全部选项文案。传入时会额外渲染全部选项。
   */
  allLabel?: string
  /**
   * 枚举值展示文案映射。未提供时直接展示枚举值。
   */
  getLabel?: (value: T) => string
  /**
   * 选项变化回调。选择全部时返回 undefined。
   */
  onChange: (value?: T) => void
  /**
   * SelectTrigger 宽度样式，默认匹配资源页筛选栏。
   */
  className?: string
}

/**
 * 渲染资源配置页通用选项下拉。
 */
export function ResourceOptionSelect<T extends string>({
  value,
  options,
  allLabel,
  getLabel,
  onChange,
  className = 'w-full md:w-44',
}: ResourceOptionSelectProps<T>) {
  return (
    <Select value={value || ALL_VALUE} onValueChange={(nextValue) => onChange(nextValue === ALL_VALUE ? undefined : (nextValue as T))}>
      <SelectTrigger className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {allLabel && <SelectItem value={ALL_VALUE}>{allLabel}</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {getLabel ? getLabel(option) : option}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
