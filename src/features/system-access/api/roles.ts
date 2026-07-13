/**
 * 角色管理后台 API。
 *
 * 该文件保持角色生命周期和权限集合替换的后端路径与字段原样，页面不得通过
 * 多次局部请求模拟整体授权变更。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  SystemRole,
  SystemRoleCreateRequest,
  SystemRolePageRequest,
  SystemRolePermissionsRequest,
  SystemRoleStatusRequest,
  SystemRoleUpdateRequest,
} from '../types'

/** 角色后台接口固定前缀。 */
const ROLE_API_PREFIX = '/admin/system/roles'

/** 按后端条件分页查询角色。 */
export function pageRoles(request: SystemRolePageRequest): Promise<PageResult<SystemRole>> {
  return apiGet(`${ROLE_API_PREFIX}/page`, request)
}

/** 查询角色管理详情。 */
export function getRole(id: number): Promise<SystemRole> {
  return apiGet(`${ROLE_API_PREFIX}/get`, { id })
}

/** 创建自定义角色并返回主键。 */
export function createRole(request: SystemRoleCreateRequest): Promise<number> {
  return apiPost(`${ROLE_API_PREFIX}/create`, request)
}

/** 更新角色展示资料。 */
export function updateRole(request: SystemRoleUpdateRequest): Promise<boolean> {
  return apiPut(`${ROLE_API_PREFIX}/update`, request)
}

/** 更新角色启用状态。 */
export function updateRoleStatus(request: SystemRoleStatusRequest): Promise<boolean> {
  return apiPut(`${ROLE_API_PREFIX}/update-status`, request)
}

/** 删除满足约束的已禁用自定义角色。 */
export function deleteRole(id: number): Promise<boolean> {
  return apiDelete(`${ROLE_API_PREFIX}/delete`, { query: { id } })
}

/** 使用乐观锁整体替换角色权限集合。 */
export function syncRolePermissions(request: SystemRolePermissionsRequest): Promise<boolean> {
  return apiPut(`${ROLE_API_PREFIX}/permissions`, request)
}
