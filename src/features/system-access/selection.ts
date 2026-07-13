/**
 * 系统访问配置的数字 ID 集合操作。
 *
 * 用户角色与角色权限都采用整体替换协议；该模块集中维护不可变集合切换，
 * 避免两个表单各自复制同一状态更新规则。
 */

/** 根据复选框状态返回添加或移除目标 ID 后的新集合。 */
export function toggleSelectedId(ids: number[], id: number, checked: boolean): number[] {
  return checked ? [...ids, id] : ids.filter((item) => item !== id)
}
