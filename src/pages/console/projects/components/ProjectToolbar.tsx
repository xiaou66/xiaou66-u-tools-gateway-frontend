/**
 * Project 页面筛选工具栏。
 *
 * 项目筛选只包含关键字和状态，查询状态由页面入口维护。
 */
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { CommonStatus } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

/**
 * Project 页面筛选工具栏属性。
 */
export type ProjectToolbarProps = {
  /**
   * 搜索关键字。
   */
  keyword: string
  /**
   * 状态筛选。
   */
  status?: CommonStatus
  /**
   * 搜索关键字变化回调。
   */
  onKeywordChange: (value: string) => void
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
 * 渲染项目配置页筛选工具栏。
 */
export function ProjectToolbar({ keyword, status, onKeywordChange, onStatusChange, onSearch }: ProjectToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识、名称或展示名称搜索" />
      <ResourceStatusSelect value={status} onChange={onStatusChange} />
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}
