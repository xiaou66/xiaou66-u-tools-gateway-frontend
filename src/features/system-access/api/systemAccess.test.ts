/**
 * 系统访问管理 API 契约测试。
 *
 * 该文件逐项锁定 `/admin` 路径、HTTP 方法形态和后端 VO 字段，防止页面测试
 * 使用 mock 后掩盖真实接口映射偏差。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import { listPermissions } from './permissions'
import { createRole, deleteRole, getRole, pageRoles, syncRolePermissions, updateRole, updateRoleStatus } from './roles'
import { clearSystemAuditLogs, getSystemAuditLog, listSystemAuditEventOptions, pageSystemAuditLogs } from './systemAudit'
import {
  assignUserRoles,
  createUser,
  getUser,
  pageUserOptions,
  pageUsers,
  resetUserPassword,
  updateUser,
  updateUserStatus,
} from './users'

vi.mock('@/shared/api/http', () => ({ apiDelete: vi.fn(), apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn() }))

describe('system-access API', () => {
  beforeEach(() => vi.clearAllMocks())

  /** 用户接口保持分页、创建、查询参数和角色整体替换契约。 */
  it('映射用户管理接口', () => {
    const createRequest = { username: 'member', displayName: '成员', enabled: true, roleIds: [1] }
    const rolesRequest = { id: 2, authorizationVersion: 4, roleIds: [1, 2] }
    void pageUsers({ pageNo: 2, pageSize: 20, keyword: '成员', enabled: true })
    void pageUserOptions({ pageNo: 2, pageSize: 20, keyword: '成员' })
    void getUser(2)
    void createUser(createRequest)
    void updateUser({ id: 2, displayName: '新名称' })
    void updateUserStatus({ id: 2, enabled: false })
    void resetUserPassword(2)
    void assignUserRoles(rolesRequest)
    expect(apiGet).toHaveBeenCalledWith('/admin/system/users/page', { pageNo: 2, pageSize: 20, keyword: '成员', enabled: true })
    expect(apiGet).toHaveBeenCalledWith('/admin/system/users/options', { pageNo: 2, pageSize: 20, keyword: '成员' })
    expect(apiGet).toHaveBeenCalledWith('/admin/system/users/get', { id: 2 })
    expect(apiPost).toHaveBeenCalledWith('/admin/system/users/create', createRequest)
    expect(apiPut).toHaveBeenCalledWith('/admin/system/users/update', { id: 2, displayName: '新名称' })
    expect(apiPut).toHaveBeenCalledWith('/admin/system/users/update-status', { id: 2, enabled: false })
    expect(apiPut).toHaveBeenCalledWith('/admin/system/users/reset-password?id=2')
    expect(apiPut).toHaveBeenCalledWith('/admin/system/users/roles', rolesRequest)
  })

  /** 角色与权限目录使用固定后台路径，删除通过 query 传递 ID。 */
  it('映射角色与权限目录接口', () => {
    const permissionsRequest = { id: 5, authorizationVersion: 7, permissionIds: [10, 11] }
    void pageRoles({ pageNo: 1, pageSize: 20, enabled: false })
    void getRole(5)
    void createRole({ code: 'ops', name: '运维', description: null, enabled: true })
    void updateRole({ id: 5, name: '运维人员', description: '维护服务' })
    void updateRoleStatus({ id: 5, enabled: false })
    void syncRolePermissions(permissionsRequest)
    void deleteRole(5)
    void listPermissions()
    expect(apiGet).toHaveBeenCalledWith('/admin/system/roles/page', { pageNo: 1, pageSize: 20, enabled: false })
    expect(apiGet).toHaveBeenCalledWith('/admin/system/roles/get', { id: 5 })
    expect(apiPost).toHaveBeenCalledWith('/admin/system/roles/create', { code: 'ops', name: '运维', description: null, enabled: true })
    expect(apiPut).toHaveBeenCalledWith('/admin/system/roles/update', { id: 5, name: '运维人员', description: '维护服务' })
    expect(apiPut).toHaveBeenCalledWith('/admin/system/roles/update-status', { id: 5, enabled: false })
    expect(apiPut).toHaveBeenCalledWith('/admin/system/roles/permissions', permissionsRequest)
    expect(apiDelete).toHaveBeenCalledWith('/admin/system/roles/delete', { query: { id: 5 } })
    expect(apiGet).toHaveBeenCalledWith('/admin/system/permissions/list')
  })

  /** 系统审计详情和清空保持独立路径，清空密码放在 DELETE body。 */
  it('映射系统审计接口', () => {
    const pageRequest = { pageNo: 1, pageSize: 20, eventType: 'USER_CREATED' }
    void pageSystemAuditLogs(pageRequest)
    void listSystemAuditEventOptions()
    void getSystemAuditLog(9)
    void clearSystemAuditLogs({ currentPassword: 'Current-Password' })
    expect(apiGet).toHaveBeenCalledWith('/admin/system/audit-logs/page', pageRequest)
    expect(apiGet).toHaveBeenCalledWith('/admin/system/audit-logs/event-options')
    expect(apiGet).toHaveBeenCalledWith('/admin/system/audit-logs/get', { id: 9 })
    expect(apiDelete).toHaveBeenCalledWith('/admin/system/audit-logs/clear', { body: { currentPassword: 'Current-Password' } })
  })
})
