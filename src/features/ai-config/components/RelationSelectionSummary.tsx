/**
 * 关系选择变更摘要。
 *
 * 摘要让管理员在保存前明确本次会新增、移除或调整多少关系，避免把集合编辑
 * 误理解为单项操作。
 */
export type RelationSelectionSummaryProps = {
  /**
   * 新增关系数量。
   */
  addCount: number
  /**
   * 移除关系数量。
   */
  removeCount: number
  /**
   * priority 调整数量。
   */
  priorityUpdateCount?: number
}

/**
 * 渲染保存前变更摘要。
 */
export function RelationSelectionSummary({ addCount, removeCount, priorityUpdateCount = 0 }: RelationSelectionSummaryProps) {
  return (
    <div className="text-sm text-muted-foreground">
      新增 {addCount} 项，移除 {removeCount} 项，调整优先级 {priorityUpdateCount} 项
    </div>
  )
}
