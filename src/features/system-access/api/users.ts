/**
 * 用户管理后台 API。
 *
 * 该文件只负责映射 `/admin/system/users` 契约，不承载页面状态或安全判断；
 * 自我限制和超级管理员保底仍由服务端作为最终安全边界。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  SystemUser,
  SystemUserCreateRequest,
  SystemUserOption,
  SystemUserOptionPageRequest,
  SystemUserPageRequest,
  SystemUserRolesRequest,
  SystemUserStatusRequest,
  SystemUserUpdateRequest,
  TemporaryPasswordResult,
} from '../types'

/** 用户后台接口固定前缀。 */
const USER_API_PREFIX = '/admin/system/users'

/** 按后端条件分页查询用户。 */
export function pageUsers(request: SystemUserPageRequest): Promise<PageResult<SystemUser>> {
  return apiGet(`${USER_API_PREFIX}/page`, request)
}

/** 分页查询精简用户选项。 */
export function pageUserOptions(request: SystemUserOptionPageRequest): Promise<PageResult<SystemUserOption>> {
  return apiGet(`${USER_API_PREFIX}/options`, request)
}

/** 查询用户管理详情。 */
export function getUser(id: number): Promise<SystemUser> {
  return apiGet(`${USER_API_PREFIX}/get`, { id })
}

/** 创建用户并接收一次性临时密码。 */
export function createUser(request: SystemUserCreateRequest): Promise<TemporaryPasswordResult> {
  return apiPost(`${USER_API_PREFIX}/create`, request)
}

/** 更新用户显示名称。 */
export function updateUser(request: SystemUserUpdateRequest): Promise<boolean> {
  return apiPut(`${USER_API_PREFIX}/update`, request)
}

/** 更新用户启用状态。 */
export function updateUserStatus(request: SystemUserStatusRequest): Promise<boolean> {
  return apiPut(`${USER_API_PREFIX}/update-status`, request)
}

/** 重置目标用户密码并接收一次性临时密码。 */
export function resetUserPassword(id: number): Promise<TemporaryPasswordResult> {
  return apiPut(`${USER_API_PREFIX}/reset-password?id=${encodeURIComponent(id)}`)
}

/** 使用乐观锁整体替换用户角色集合。 */
export function assignUserRoles(request: SystemUserRolesRequest): Promise<boolean> {
  return apiPut(`${USER_API_PREFIX}/roles`, request)
}
