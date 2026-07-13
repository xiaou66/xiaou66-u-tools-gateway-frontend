/**
 * 用户管理页面测试。
 *
 * 该文件锁定服务端分页、一次性临时密码、自我操作限制和授权乐观锁，防止
 * 页面把安全约束退化为仅依赖后端报错的不可见行为。
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/features/auth/useAuth'
import {
  assignUserRoles,
  createUser,
  pageUsers,
  resetUserPassword,
  updateUser,
  updateUserStatus,
} from '@/features/system-access/api/users'
import { pageRoles } from '@/features/system-access/api/roles'
import type { SystemRole, SystemUser } from '@/features/system-access/types'
import { ApiError } from '@/shared/api/types'
import { ExpectedErrorBoundary } from '@/test/ExpectedErrorBoundary'
import { UsersPage } from './UsersPage'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/features/system-access/api/users', () => ({
  assignUserRoles: vi.fn(),
  createUser: vi.fn(),
  pageUsers: vi.fn(),
  resetUserPassword: vi.fn(),
  updateUser: vi.fn(),
  updateUserStatus: vi.fn(),
}))
vi.mock('@/features/system-access/api/roles', () => ({ pageRoles: vi.fn() }))

const mockedUseAuth = vi.mocked(useAuth)
const mockedAssignUserRoles = vi.mocked(assignUserRoles)
const mockedCreateUser = vi.mocked(createUser)
const mockedPageRoles = vi.mocked(pageRoles)
const mockedPageUsers = vi.mocked(pageUsers)
const mockedResetPassword = vi.mocked(resetUserPassword)
const mockedUpdateUser = vi.mocked(updateUser)
const mockedUpdateStatus = vi.mocked(updateUserStatus)

/** 构造用户管理响应。 */
function user(overrides: Partial<SystemUser> = {}): SystemUser {
  return {
    id: 2,
    username: 'member',
    displayName: '成员',
    enabled: true,
    mustChangePassword: false,
    authorizationVersion: 4,
    roleIds: [11],
    lastLoginTime: '2026-07-13T08:00:00',
    createTime: '2026-07-12T08:00:00',
    ...overrides,
  }
}

/** 构造角色选项。 */
function role(overrides: Partial<SystemRole> = {}): SystemRole {
  return {
    id: 11,
    code: 'config_admin',
    name: '配置管理员',
    description: '维护业务配置',
    enabled: true,
    builtIn: true,
    authorizationVersion: 1,
    permissionIds: [],
    userCount: 1,
    permissionCount: 3,
    ...overrides,
  }
}

describe('UsersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseAuth.mockReturnValue({
      identity: {
        token: null,
        user: { id: 1, username: 'admin', displayName: '管理员' },
        roles: ['super_admin'],
        permissions: ['*'],
        mustChangePassword: false,
      },
      hasPermission: () => true,
    } as unknown as ReturnType<typeof useAuth>)
    mockedPageUsers.mockResolvedValue({ list: [user()], total: 21 })
    mockedPageRoles.mockResolvedValue({
      list: [role(), role({ id: 12, code: 'auditor', name: '审计员' })],
      total: 2,
    })
    mockedCreateUser.mockResolvedValue({ id: 3, temporaryPassword: 'Temp-Only-9' })
    mockedUpdateUser.mockResolvedValue(true)
    mockedUpdateStatus.mockResolvedValue(true)
    mockedResetPassword.mockResolvedValue({ id: 2, temporaryPassword: 'Reset-Only-8' })
    mockedAssignUserRoles.mockResolvedValue(true)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      /** 测试环境不需要布局变化通知。 */
      observe() {}
      /** 测试环境不需要取消单个监听。 */
      unobserve() {}
      /** 测试环境不需要维护监听集合。 */
      disconnect() {}
    })
  })

  /** 查询与翻页必须完整使用后端字段，筛选变化后回到第一页。 */
  it('执行服务端分页筛选', async () => {
    const actor = userEvent.setup()
    render(<UsersPage />)

    await waitFor(() => expect(mockedPageUsers).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
    await actor.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(mockedPageUsers).toHaveBeenLastCalledWith({ pageNo: 2, pageSize: 20 }))

    await actor.type(screen.getByLabelText('用户关键字'), '研发')
    await actor.click(screen.getByRole('combobox', { name: '用户状态' }))
    await actor.click(await screen.findByRole('option', { name: '已禁用' }))
    await actor.click(screen.getByRole('button', { name: '查询' }))
    await waitFor(() => expect(mockedPageUsers).toHaveBeenLastCalledWith({
      pageNo: 1,
      pageSize: 20,
      keyword: '研发',
      enabled: false,
    }))
  })

  /** 创建成功只展示本次临时密码，并允许复制。 */
  it('创建用户并一次性展示临时密码', async () => {
    const actor = userEvent.setup()
    const clipboardWrite = vi.spyOn(navigator.clipboard, 'writeText')
    render(<UsersPage />)

    await actor.click(await screen.findByRole('button', { name: '创建用户' }))
    await actor.type(screen.getByLabelText('用户名'), 'new-member')
    await actor.type(screen.getByLabelText('显示名称'), '新成员')
    await actor.click(screen.getByRole('checkbox', { name: '审计员' }))
    await actor.click(screen.getByRole('button', { name: '确认创建' }))

    await waitFor(() => expect(mockedCreateUser).toHaveBeenCalledWith({
      username: 'new-member',
      displayName: '新成员',
      enabled: true,
      roleIds: [12],
    }))
    expect(await screen.findByText('Temp-Only-9')).toBeInTheDocument()
    await actor.click(screen.getByRole('button', { name: '复制临时密码' }))
    expect(clipboardWrite).toHaveBeenCalledWith('Temp-Only-9')
    await actor.click(screen.getByRole('button', { name: '关闭临时密码' }))
    expect(screen.queryByText('Temp-Only-9')).not.toBeInTheDocument()
  })

  /** 创建失败必须留在当前弹窗，并在弹窗内展示服务端错误。 */
  it('在创建弹窗内展示写操作失败', async () => {
    const actor = userEvent.setup()
    mockedCreateUser.mockRejectedValueOnce(new Error('用户名已存在'))
    render(<UsersPage />)

    await actor.click(await screen.findByRole('button', { name: '创建用户' }))
    await actor.type(screen.getByLabelText('用户名'), 'member')
    await actor.type(screen.getByLabelText('显示名称'), '重复成员')
    await actor.click(screen.getByRole('button', { name: '确认创建' }))

    const dialog = screen.getByRole('dialog')
    expect(await within(dialog).findByText('用户名已存在')).toBeInTheDocument()
  })

  /** 当前用户只能编辑自己的显示名称，危险操作入口不得渲染。 */
  it('隐藏当前用户的启停重置和角色分配入口', async () => {
    mockedPageUsers.mockResolvedValue({
      list: [user({ id: 1, username: 'admin', displayName: '管理员' })],
      total: 1,
    })
    render(<UsersPage />)

    const row = await screen.findByRole('row', { name: /admin/ })
    expect(within(row).getByRole('button', { name: '编辑 admin' })).toBeInTheDocument()
    expect(within(row).queryByRole('button', { name: '禁用 admin' })).not.toBeInTheDocument()
    expect(within(row).queryByRole('button', { name: '重置 admin 密码' })).not.toBeInTheDocument()
    expect(within(row).queryByRole('button', { name: '分配 admin 角色' })).not.toBeInTheDocument()
  })

  /** 资料编辑、状态确认和密码重置分别调用对应契约。 */
  it('编辑显示名称并确认危险操作', async () => {
    const actor = userEvent.setup()
    render(<UsersPage />)
    await screen.findByText('member')

    await actor.click(screen.getByRole('button', { name: '编辑 member' }))
    const displayName = screen.getByLabelText('显示名称')
    await actor.clear(displayName)
    await actor.type(displayName, '研发成员')
    await actor.click(screen.getByRole('button', { name: '保存资料' }))
    await waitFor(() => expect(mockedUpdateUser).toHaveBeenCalledWith({ id: 2, displayName: '研发成员' }))

    await actor.click(screen.getByRole('button', { name: '禁用 member' }))
    await actor.click(screen.getByRole('button', { name: '确认禁用' }))
    await waitFor(() => expect(mockedUpdateStatus).toHaveBeenCalledWith({ id: 2, enabled: false }))

    await actor.click(screen.getByRole('button', { name: '重置 member 密码' }))
    await actor.click(screen.getByRole('button', { name: '确认重置' }))
    expect(await screen.findByText('Reset-Only-8')).toBeInTheDocument()
  })

  /** 409 后关闭旧弹窗，重新打开时必须使用刷新后的授权版本。 */
  it('角色分配冲突后从新版本重新打开', async () => {
    const actor = userEvent.setup()
    mockedPageUsers
      .mockResolvedValueOnce({ list: [user({ authorizationVersion: 4 })], total: 1 })
      .mockResolvedValue({ list: [user({ authorizationVersion: 5 })], total: 1 })
    mockedAssignUserRoles.mockRejectedValueOnce(new ApiError('授权已被其他管理员修改，请刷新后重试', { code: 409 }))
    render(<UsersPage />)
    await screen.findByText('member')

    await actor.click(screen.getByRole('button', { name: '分配 member 角色' }))
    await actor.click(screen.getByRole('checkbox', { name: '审计员' }))
    await actor.click(screen.getByRole('button', { name: '保存角色' }))

    await waitFor(() => expect(mockedAssignUserRoles).toHaveBeenCalledWith({
      id: 2,
      authorizationVersion: 4,
      roleIds: [11, 12],
    }))
    expect(await screen.findByText('授权已被其他管理员修改，请刷新后重试')).toBeInTheDocument()
    await waitFor(() => expect(mockedPageUsers).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await actor.click(screen.getByRole('button', { name: '分配 member 角色' }))
    await actor.click(screen.getByRole('button', { name: '保存角色' }))
    await waitFor(() => expect(mockedAssignUserRoles).toHaveBeenLastCalledWith({
      id: 2,
      authorizationVersion: 5,
      roleIds: [11],
    }))
  })

  /** 只有用户读权限时不得请求角色目录，用户主列表仍可正常加载。 */
  it('最小用户读权限不请求角色目录', async () => {
    const permissions = ['system:user:read']
    mockedUseAuth.mockReturnValue({
      identity: { token: null, user: { id: 1, username: 'reader', displayName: '只读用户' }, roles: [], permissions, mustChangePassword: false },
      hasPermission: (code: string) => permissions.includes(code),
    } as unknown as ReturnType<typeof useAuth>)
    render(<UsersPage />)

    expect(await screen.findByText('member')).toBeInTheDocument()
    expect(mockedPageRoles).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: '分配 member 角色' })).not.toBeInTheDocument()
  })

  /** 无角色读权限时仍可创建不带角色的用户，且不渲染角色选择。 */
  it('无角色读权限时创建无角色用户', async () => {
    const permissions = ['system:user:read', 'system:user:create']
    mockedUseAuth.mockReturnValue({
      identity: { token: null, user: { id: 1, username: 'creator', displayName: '用户创建者' }, roles: [], permissions, mustChangePassword: false },
      hasPermission: (code: string) => permissions.includes(code),
    } as unknown as ReturnType<typeof useAuth>)
    const actor = userEvent.setup()
    render(<UsersPage />)

    await actor.click(await screen.findByRole('button', { name: '创建用户' }))
    expect(screen.queryByRole('checkbox', { name: '配置管理员' })).not.toBeInTheDocument()
    await actor.type(screen.getByLabelText('用户名'), 'plain-member')
    await actor.type(screen.getByLabelText('显示名称'), '普通成员')
    await actor.click(screen.getByRole('button', { name: '确认创建' }))

    await waitFor(() => expect(mockedCreateUser).toHaveBeenCalledWith({
      username: 'plain-member',
      displayName: '普通成员',
      enabled: true,
      roleIds: [],
    }))
    expect(mockedPageRoles).not.toHaveBeenCalled()
  })

  /** API 违反 Error 契约时必须抛给页面边界，不能展示默认伪错误。 */
  it('非 Error 用户 API 异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockedPageUsers.mockRejectedValueOnce('invalid rejection')
    render(<ExpectedErrorBoundary><UsersPage /></ExpectedErrorBoundary>)

    expect(await screen.findByText('TypeError:用户管理 API 边界收到非 Error 异常')).toBeInTheDocument()
    expect(screen.queryByText('加载用户失败')).not.toBeInTheDocument()
    consoleError.mockRestore()
  })
})
