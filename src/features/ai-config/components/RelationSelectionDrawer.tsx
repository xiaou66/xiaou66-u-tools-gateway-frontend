/**
 * 通用关系选择抽屉。
 *
 * 该组件只负责候选池展示、筛选条件、加载状态和保存动作编排。具体业务卡片、
 * 差异计算、实时保存和 priority 等关系字段由调用方提供，避免通用层理解业务语义。
 */
import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { RelationSelectionSummary } from '@/features/ai-config/components/RelationSelectionSummary'
import { RelationSelectionToolbar, type SelectionFilter } from '@/features/ai-config/components/RelationSelectionToolbar'
import type { CommonStatus } from '@/features/ai-config/types'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'

/**
 * 关系选择抽屉属性。
 */
export type RelationSelectionDrawerProps<TItem> = {
  /**
   * 抽屉是否打开。
   */
  open: boolean
  /**
   * 抽屉标题。
   */
  title: string
  /**
   * 抽屉说明。
   */
  description: string
  /**
   * 搜索关键字。
   */
  keyword: string
  /**
   * 资源状态筛选。
   */
  status?: CommonStatus
  /**
   * 勾选状态筛选。
   */
  selectionFilter: SelectionFilter
  /**
   * 当前视图候选项。
   */
  items: TItem[]
  /**
   * 是否正在加载。
   */
  loading: boolean
  /**
   * 保存模式。批量模式显示差异摘要和保存按钮，实时模式只展示候选池与关闭动作。
   */
  saveMode?: 'manual' | 'realtime'
  /**
   * 是否正在保存。实时模式下由卡片表达单项保存态。
   */
  saving?: boolean
  /**
   * 错误信息。
   */
  error: string
  /**
   * 新增关系数量。
   */
  addCount?: number
  /**
   * 移除关系数量。
   */
  removeCount?: number
  /**
   * priority 调整数量。
   */
  priorityUpdateCount?: number
  /**
   * 是否存在未保存变更。
   */
  hasChanges?: boolean
  /**
   * 抽屉开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 搜索关键字变化回调。
   */
  onKeywordChange: (value: string) => void
  /**
   * 资源状态筛选变化回调。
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
  /**
   * 重试动作回调。
   */
  onRetry: () => void
  /**
   * 保存动作回调。
   */
  onSave?: () => Promise<void>
  /**
   * 候选项渲染函数。
   */
  renderItem: (item: TItem) => ReactNode
}

/**
 * 渲染通用关系选择抽屉。
 */
export function RelationSelectionDrawer<TItem>({
  open,
  title,
  description,
  keyword,
  status,
  selectionFilter,
  items,
  loading,
  saveMode = 'manual',
  saving = false,
  error,
  addCount = 0,
  removeCount = 0,
  priorityUpdateCount = 0,
  hasChanges = false,
  onOpenChange,
  onKeywordChange,
  onStatusChange,
  onSelectionFilterChange,
  onSearch,
  onRetry,
  onSave,
  renderItem,
}: RelationSelectionDrawerProps<TItem>) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        <RelationSelectionToolbar
          keyword={keyword}
          status={status}
          selectionFilter={selectionFilter}
          onKeywordChange={onKeywordChange}
          onStatusChange={onStatusChange}
          onSelectionFilterChange={onSelectionFilterChange}
          onSearch={onSearch}
        />
        {error && (
          <div className="border-b border-border p-4">
            <Alert variant="destructive">
              <AlertTitle>加载或保存失败</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="animate-spin" />
              正在加载候选项...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              没有匹配的候选项。
            </div>
          ) : (
            <div className="grid gap-3">{items.map(renderItem)}</div>
          )}
        </div>
        {saveMode === 'manual' ? (
          <DrawerFooter className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <RelationSelectionSummary addCount={addCount} removeCount={removeCount} priorityUpdateCount={priorityUpdateCount} />
            <div className="flex justify-end gap-2">
              {error && (
                <Button variant="outline" onClick={onRetry}>
                  重试
                </Button>
              )}
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button disabled={!hasChanges || saving || loading} onClick={() => void onSave?.()}>
                {saving ? '保存中...' : '保存'}
              </Button>
            </div>
          </DrawerFooter>
        ) : (
          <DrawerFooter className="flex justify-end gap-2">
            {error && (
              <Button variant="outline" onClick={onRetry}>
                重试
              </Button>
            )}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  )
}
