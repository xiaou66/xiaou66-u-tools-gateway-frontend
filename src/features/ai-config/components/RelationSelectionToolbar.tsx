/**
 * 关系选择抽屉工具栏。
 *
 * 搜索、资源状态筛选和勾选状态筛选都只改变候选池视图，不改变用户已经编辑的
 * 临时选择集合。
 */
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { CommonStatus } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

/**
 * 选择状态筛选值。
 */
export type SelectionFilter = 'all' | 'checked' | 'unchecked'

/**
 * 关系选择工具栏属性。
 */
export type RelationSelectionToolbarProps = {
  /**
   * 搜索关键字。
   */
  keyword: string
  /**
   * 资源启用状态筛选。
   */
  status?: CommonStatus
  /**
   * 当前勾选状态筛选。
   */
  selectionFilter: SelectionFilter
  /**
   * 搜索关键字变化回调。
   */
  onKeywordChange: (value: string) => void
  /**
   * 资源状态变化回调。
   */
  onStatusChange: (value?: CommonStatus) => void
  /**
   * 勾选状态筛选变化回调。
   */
  onSelectionFilterChange: (value: SelectionFilter) => void
  /**
   * 查询动作回调。
   */
  onSearch: () => void
}

/**
 * 渲染关系选择工具栏。
 */
export function RelationSelectionToolbar({
  keyword,
  status,
  selectionFilter,
  onKeywordChange,
  onStatusChange,
  onSelectionFilterChange,
  onSearch,
}: RelationSelectionToolbarProps) {
  return (
    <div className="grid gap-3 border-b border-border p-4 md:grid-cols-[1fr_auto_auto_auto] md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识或名称搜索" />
      <ResourceStatusSelect value={status} onChange={onStatusChange} />
      <Select value={selectionFilter} onValueChange={(value) => onSelectionFilterChange(value as SelectionFilter)}>
        <SelectTrigger className="w-full md:w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">全部选择</SelectItem>
            <SelectItem value="checked">已勾选</SelectItem>
            <SelectItem value="unchecked">未勾选</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}
