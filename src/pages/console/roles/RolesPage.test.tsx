/**
 * 角色管理页面测试。
 *
 * 该文件锁定角色生命周期约束、内置保护、可授予权限子集和授权乐观锁，
 * 确保权限配置始终通过分组 Checkbox 形成完整替换请求。
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/features/auth/useAuth'
import { listPermissions } from '@/features/system-access/api/permissions'
import { createRole, deleteRole, pageRoles, syncRolePermissions, updateRole, updateRoleStatus } from '@/features/system-access/api/roles'
import type { SystemPermission, SystemRole } from '@/features/system-access/types'
import { ApiError } from '@/shared/api/types'
import { ExpectedErrorBoundary } from '@/test/ExpectedErrorBoundary'
import { RolesPage } from './RolesPage'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/features/system-access/api/permissions', () => ({ listPermissions: vi.fn() }))
vi.mock('@/features/system-access/api/roles', () => ({
  createRole: vi.fn(),
  deleteRole: vi.fn(),
  pageRoles: vi.fn(),
  syncRolePermissions: vi.fn(),
  updateRole: vi.fn(),
  updateRoleStatus: vi.fn(),
}))

const mockedUseAuth = vi.mocked(useAuth)
const mockedListPermissions = vi.mocked(listPermissions)
const mockedCreateRole = vi.mocked(createRole)
const mockedDeleteRole = vi.mocked(deleteRole)
const mockedPageRoles = vi.mocked(pageRoles)
const mockedSyncPermissions = vi.mocked(syncRolePermissions)
const mockedUpdateRole = vi.mocked(updateRole)
const mockedUpdateStatus = vi.mocked(updateRoleStatus)

/** 构造角色响应。 */
function role(overrides: Partial<SystemRole> = {}): SystemRole {
  return {
    id: 20,
    code: 'support',
    name: '支持人员',
    description: '处理日常支持',
    enabled: false,
    builtIn: false,
    authorizationVersion: 7,
    permissionIds: [101],
    userCount: 0,
    permissionCount: 1,
    ...overrides,
  }
}

/** 构造权限目录项。 */
function permission(overrides: Partial<SystemPermission> = {}): SystemPermission {
  return {
    id: 101,
    code: 'system:user:read',
    name: '查看用户',
    description: '查看用户列表与详情',
    domain: 'system',
    resource: 'user',
    action: 'read',
    displayOrder: 1,
    ...overrides,
  }
}

describe('RolesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const permissions = ['system:user:read', 'system:permission:read', 'system:role:read', 'system:role:create', 'system:role:update', 'system:role:update-status', 'system:role:delete', 'system:role:assign-permission']
    mockedUseAuth.mockReturnValue({
      identity: {
        token: null,
        user: { id: 8, username: 'role-admin', displayName: '角色管理员' },
        roles: ['role_admin'],
        permissions,
        mustChangePassword: false,
      },
      hasPermission: (code: string) => permissions.includes(code),
    } as unknown as ReturnType<typeof useAuth>)
    mockedPageRoles.mockResolvedValue({ list: [role()], total: 21 })
    mockedListPermissions.mockResolvedValue([
      permission(),
      permission({ id: 102, code: 'system:user:create', name: '创建用户', action: 'create', displayOrder: 2 }),
      permission({ id: 201, code: 'ai:project:read', name: '查看项目', description: '查看项目配置', domain: 'ai', resource: 'project', displayOrder: 3 }),
    ])
    mockedCreateRole.mockResolvedValue(30)
    mockedUpdateRole.mockResolvedValue(true)
    mockedUpdateStatus.mockResolvedValue(true)
    mockedDeleteRole.mockResolvedValue(true)
    mockedSyncPermissions.mockResolvedValue(true)
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      /** 测试环境不需要布局变化通知。 */ observe() {}
      /** 测试环境不需要取消单个监听。 */ unobserve() {}
      /** 测试环境不需要维护监听集合。 */ disconnect() {}
    })
  })

  /** 角色列表使用服务端分页，查询字段保持后端命名。 */
  it('执行角色分页筛选', async () => {
    const actor = userEvent.setup()
    render(<RolesPage />)
    await waitFor(() => expect(mockedPageRoles).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
    await actor.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(mockedPageRoles).toHaveBeenLastCalledWith({ pageNo: 2, pageSize: 20 }))
    await actor.type(screen.getByLabelText('角色关键字'), '支持')
    await actor.click(screen.getByRole('button', { name: '查询' }))
    await waitFor(() => expect(mockedPageRoles).toHaveBeenLastCalledWith({ pageNo: 1, pageSize: 20, keyword: '支持' }))
  })

  /** 创建与编辑不得发送可变角色编码。 */
  it('创建角色并只编辑展示资料', async () => {
    const actor = userEvent.setup()
    render(<RolesPage />)
    await actor.click(await screen.findByRole('button', { name: '创建角色' }))
    await actor.type(screen.getByLabelText('角色编码'), 'ops')
    await actor.type(screen.getByLabelText('角色名称'), '运维人员')
    await actor.type(screen.getByLabelText('职责说明'), '维护服务')
    await actor.click(screen.getByRole('button', { name: '确认创建' }))
    await waitFor(() => expect(mockedCreateRole).toHaveBeenCalledWith({ code: 'ops', name: '运维人员', description: '维护服务', enabled: true }))

    await actor.click(screen.getByRole('button', { name: '编辑 support' }))
    expect(screen.getByText('support')).toBeInTheDocument()
    const name = screen.getByLabelText('角色名称')
    await actor.clear(name)
    await actor.type(name, '一线支持')
    await actor.click(screen.getByRole('button', { name: '保存角色' }))
    await waitFor(() => expect(mockedUpdateRole).toHaveBeenCalledWith({ id: 20, name: '一线支持', description: '处理日常支持' }))
  })

  /** 内置角色完全不可管理，自定义角色删除受状态与关联人数约束。 */
  it('保护内置角色并限制删除入口', async () => {
    mockedPageRoles.mockResolvedValue({
      list: [
        role({ id: 1, code: 'super_admin', name: '超级管理员', builtIn: true, enabled: true }),
        role({ id: 2, code: 'used', name: '在用角色', userCount: 2 }),
        role(),
      ],
      total: 3,
    })
    const actor = userEvent.setup()
    render(<RolesPage />)
    const builtInRow = await screen.findByRole('row', { name: /super_admin/ })
    expect(within(builtInRow).queryAllByRole('button')).toHaveLength(0)
    const usedRow = screen.getByRole('row', { name: /used/ })
    expect(within(usedRow).getByRole('button', { name: '删除 used' })).toBeDisabled()
    await actor.click(screen.getByRole('button', { name: '删除 support' }))
    await actor.click(screen.getByRole('button', { name: '确认删除' }))
    await waitFor(() => expect(mockedDeleteRole).toHaveBeenCalledWith(20))
  })

  /** 非超级管理员只能勾选自己实时拥有的权限，并携带角色版本。 */
  it('按中文领域资源分组并限制可授予权限', async () => {
    const actor = userEvent.setup()
    render(<RolesPage />)
    await actor.click(await screen.findByRole('button', { name: '配置 support 权限' }))
    expect(await screen.findByText('系统管理')).toBeInTheDocument()
    expect(screen.getByText('用户管理')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: '查看用户' })).toBeEnabled()
    expect(screen.queryByRole('checkbox', { name: '创建用户' })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: '查看项目' })).not.toBeInTheDocument()
    await actor.click(screen.getByRole('checkbox', { name: '查看用户' }))
    await actor.click(screen.getByRole('button', { name: '保存权限' }))
    await waitFor(() => expect(mockedSyncPermissions).toHaveBeenCalledWith({ id: 20, authorizationVersion: 7, permissionIds: [] }))
  })

  /** 含有操作者不可授予权限的角色不得进入整体替换流程。 */
  it('禁止配置包含越界权限的角色', async () => {
    mockedPageRoles.mockResolvedValue({ list: [role({ permissionIds: [101, 201], permissionCount: 2 })], total: 1 })
    const actor = userEvent.setup()
    render(<RolesPage />)

    const button = await screen.findByRole('button', { name: '配置 support 权限' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('title', '角色包含当前用户不可授予的权限，无法配置')
    await actor.click(button)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(mockedSyncPermissions).not.toHaveBeenCalled()
  })

  /** 非冲突写失败必须留在权限 Drawer 内展示。 */
  it('在权限抽屉内展示写操作失败', async () => {
    const actor = userEvent.setup()
    mockedSyncPermissions.mockRejectedValueOnce(new Error('权限集合不合法'))
    render(<RolesPage />)

    await actor.click(await screen.findByRole('button', { name: '配置 support 权限' }))
    await actor.click(screen.getByRole('button', { name: '保存权限' }))
    const drawer = screen.getByRole('dialog')
    expect(await within(drawer).findByText('权限集合不合法')).toBeInTheDocument()
  })

  /** 409 后关闭旧 Drawer，重新打开时必须提交刷新后的版本。 */
  it('角色权限冲突后从新版本重新打开', async () => {
    const actor = userEvent.setup()
    mockedPageRoles
      .mockResolvedValueOnce({ list: [role({ authorizationVersion: 7 })], total: 1 })
      .mockResolvedValue({ list: [role({ authorizationVersion: 8 })], total: 1 })
    mockedSyncPermissions.mockRejectedValueOnce(new ApiError('授权已被其他管理员修改，请刷新后重试', { code: 409 }))
    render(<RolesPage />)
    await actor.click(await screen.findByRole('button', { name: '配置 support 权限' }))
    await actor.click(screen.getByRole('button', { name: '保存权限' }))
    expect(await screen.findByText('授权已被其他管理员修改，请刷新后重试')).toBeInTheDocument()
    await waitFor(() => expect(mockedPageRoles).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await actor.click(screen.getByRole('button', { name: '配置 support 权限' }))
    await actor.click(screen.getByRole('button', { name: '保存权限' }))
    await waitFor(() => expect(mockedSyncPermissions).toHaveBeenLastCalledWith({ id: 20, authorizationVersion: 8, permissionIds: [101] }))
  })

  /** 只有角色读权限时不得请求权限目录，角色主列表仍可正常加载。 */
  it('最小角色读权限不请求权限目录', async () => {
    const permissions = ['system:role:read']
    mockedUseAuth.mockReturnValue({
      identity: { token: null, user: { id: 8, username: 'reader', displayName: '角色读者' }, roles: [], permissions, mustChangePassword: false },
      hasPermission: (code: string) => permissions.includes(code),
    } as unknown as ReturnType<typeof useAuth>)
    render(<RolesPage />)

    expect(await screen.findByText('support')).toBeInTheDocument()
    expect(mockedListPermissions).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: '配置 support 权限' })).not.toBeInTheDocument()
  })

  /** API 违反 Error 契约时必须抛给页面边界，不能展示默认伪错误。 */
  it('非 Error 角色 API 异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockedPageRoles.mockRejectedValueOnce('invalid rejection')
    render(<ExpectedErrorBoundary><RolesPage /></ExpectedErrorBoundary>)

    expect(await screen.findByText('TypeError:角色管理 API 边界收到非 Error 异常')).toBeInTheDocument()
    expect(screen.queryByText('加载角色失败')).not.toBeInTheDocument()
    consoleError.mockRestore()
  })
})
