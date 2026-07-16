/**
 * 系统访问管理领域类型。
 *
 * 该文件逐字段映射系统域后台 VO，供用户、角色、权限目录和系统审计页面
 * 共享；字段命名保持后端协议原样，避免页面层自行转换导致契约漂移。
 */
import type { PageParam } from '@/shared/api/types'

/** 用户管理响应。 */
export type SystemUser = {
  /** 用户主键。 */
  id: number
  /** 创建后不可修改的稳定用户名。 */
  username: string
  /** 控制台显示名称。 */
  displayName: string
  /** 账号是否启用。 */
  enabled: boolean
  /** 是否仍处于强制改密状态。 */
  mustChangePassword: boolean
  /** 用户角色集合的乐观锁版本。 */
  authorizationVersion: number
  /** 当前角色 ID 集合。 */
  roleIds: number[]
  /** 最近登录时间，未登录时为空。 */
  lastLoginTime: string | null
  /** 创建时间。 */
  createTime: string
}

/** 用户分页请求。 */
export type SystemUserPageRequest = PageParam & {
  /** 匹配用户名或显示名称。 */
  keyword?: string
  /** 启用状态筛选。 */
  enabled?: boolean
}

/** 精简用户选项。 */
export type SystemUserOption = {
  /** 用户主键。 */
  id: number
  /** 稳定用户名。 */
  username: string
  /** 用户显示名称。 */
  displayName: string
}

/** 用户选项分页请求。 */
export type SystemUserOptionPageRequest = PageParam & {
  /** 用户名或显示名称关键字。 */
  keyword?: string
}

/** 用户创建请求。 */
export type SystemUserCreateRequest = {
  /** 创建后不可修改的用户名。 */
  username: string
  /** 用户显示名称。 */
  displayName: string
  /** 初始启用状态。 */
  enabled: boolean
  /** 初始角色 ID 集合，允许为空数组。 */
  roleIds: number[]
  /** 授予超级管理员角色时的当前操作者密码。 */
  currentPassword?: string
}

/** 创建用户或重置密码的一次性响应。 */
export type TemporaryPasswordResult = {
  /** 目标用户 ID。 */
  id: number
  /** 只允许在本次响应中展示的临时密码。 */
  temporaryPassword: string
}

/** 用户显示资料更新请求。 */
export type SystemUserUpdateRequest = Pick<SystemUser, 'id' | 'displayName'>

/** 用户状态更新请求。 */
export type SystemUserStatusRequest = Pick<SystemUser, 'id' | 'enabled'>

/** 用户角色整体替换请求。 */
export type SystemUserRolesRequest = {
  /** 目标用户 ID。 */
  id: number
  /** 客户端读取到的授权版本。 */
  authorizationVersion: number
  /** 完整目标角色 ID 集合。 */
  roleIds: number[]
  /** 涉及超级管理员角色变化时的当前操作者密码。 */
  currentPassword?: string
}

/** 角色管理响应。 */
export type SystemRole = {
  /** 角色主键。 */
  id: number
  /** 创建后不可修改的稳定编码。 */
  code: string
  /** 中文角色名称。 */
  name: string
  /** 职责说明。 */
  description: string | null
  /** 角色是否启用。 */
  enabled: boolean
  /** 是否为系统内置角色。 */
  builtIn: boolean
  /** 角色权限集合的乐观锁版本。 */
  authorizationVersion: number
  /** 当前权限 ID 集合。 */
  permissionIds: number[]
  /** 关联用户数。 */
  userCount: number
  /** 权限数量。 */
  permissionCount: number
}

/** 角色分页请求。 */
export type SystemRolePageRequest = PageParam & {
  /** 匹配角色编码或名称。 */
  keyword?: string
  /** 启用状态筛选。 */
  enabled?: boolean
}

/** 角色创建请求。 */
export type SystemRoleCreateRequest = Pick<SystemRole, 'code' | 'name' | 'description' | 'enabled'>

/** 角色展示资料更新请求。 */
export type SystemRoleUpdateRequest = Pick<SystemRole, 'id' | 'name' | 'description'>

/** 角色状态更新请求。 */
export type SystemRoleStatusRequest = Pick<SystemRole, 'id' | 'enabled'>

/** 角色权限整体替换请求。 */
export type SystemRolePermissionsRequest = {
  /** 目标角色 ID。 */
  id: number
  /** 客户端读取到的授权版本。 */
  authorizationVersion: number
  /** 完整目标权限 ID 集合。 */
  permissionIds: number[]
}

/** 只读权限目录项。 */
export type SystemPermission = {
  /** 权限主键。 */
  id: number
  /** 稳定英文权限码。 */
  code: string
  /** 中文权限名称。 */
  name: string
  /** 中文权限说明。 */
  description: string
  /** 所属领域。 */
  domain: string
  /** 所属资源。 */
  resource: string
  /** 权限动作。 */
  action: string
  /** 后端展示顺序。 */
  displayOrder: number
}

/** 系统审计记录与详情响应。 */
export type SystemAuditLog = {
  /** 审计主键。 */
  id: number
  /** 稳定事件类型。 */
  eventType: string
  /** 后端事件目录提供的中文名称。 */
  eventName: string
  /** 操作者用户 ID，匿名事件时为空。 */
  operatorUserId: number | null
  /** 操作者显示快照。 */
  operatorDisplaySnapshot: string | null
  /** 目标类型。 */
  targetType: string | null
  /** 目标 ID。 */
  targetId: number | null
  /** 目标显示快照。 */
  targetDisplaySnapshot: string | null
  /** 来源 IP。 */
  sourceIp: string | null
  /** 结果状态。 */
  resultStatus: 'SUCCESS' | 'FAILED'
  /** 已脱敏的变更摘要 JSON。 */
  changeSummary: string | null
  /** 内部失败分类。 */
  errorSummary: string | null
  /** 事件发生时间。 */
  occurredAt: string
}

/** 系统审计事件选项。 */
export type SystemAuditEventOption = {
  /** 稳定事件值。 */
  value: string
  /** 中文事件名称。 */
  label: string
}

/** 系统审计分页组合筛选。 */
export type SystemAuditPageRequest = PageParam & {
  /** 起始发生时间，包含边界。 */
  startTime?: string
  /** 结束发生时间，包含边界。 */
  endTime?: string
  /** 操作者用户 ID。 */
  operatorUserId?: number
  /** 事件类型。 */
  eventType?: string
  /** 目标类型。 */
  targetType?: string
  /** 目标 ID。 */
  targetId?: number
  /** 结果状态。 */
  resultStatus?: 'SUCCESS' | 'FAILED'
}

/** 系统审计清空二次认证请求。 */
export type SystemAuditClearRequest = {
  /** 当前超级管理员密码。 */
  currentPassword: string
}
