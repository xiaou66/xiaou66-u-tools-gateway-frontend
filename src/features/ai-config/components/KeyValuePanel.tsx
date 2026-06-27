/**
 * 键值信息面板。
 *
 * prepare-context 返回结果包含 Project、Scenario 等小块元信息，使用该组件
 * 可以让调试页面以稳定格式展示结构化字段。
 */
import type { ReactNode } from 'react'

/**
 * 键值面板条目。
 */
export type KeyValueItem = {
  /**
   * 字段名称。
   */
  label: string
  /**
   * 字段值，允许传入徽标或其他轻量节点。
   */
  value?: ReactNode
}

/**
 * 渲染紧凑键值面板。
 */
export function KeyValuePanel({ items }: { items: KeyValueItem[] }) {
  return (
    <dl className="grid grid-cols-1 overflow-hidden rounded-lg border border-border md:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="border-b border-border p-3 last:border-b-0 md:border-r md:[&:nth-child(2n)]:border-r-0">
          <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 text-sm text-foreground">{item.value || '-'}</dd>
        </div>
      ))}
    </dl>
  )
}
