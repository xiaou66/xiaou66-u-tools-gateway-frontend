/**
 * 系统操作审计页面测试。
 *
 * 该文件锁定服务端组合筛选、详情安全摘要和超级管理员清空流程，确保系统
 * 审计与 MCP 调用审计保持独立，并且销毁历史必须经过当前密码二次认证。
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/useAuth'
import { pageUserOptions } from '@/features/system-access/api/users'
import {
  clearSystemAuditLogs,
  getSystemAuditLog,
  listSystemAuditEventOptions,
  pageSystemAuditLogs,
} from '@/features/system-access/api/systemAudit'
import type { SystemAuditLog } from '@/features/system-access/types'
import { ExpectedErrorBoundary } from '@/test/ExpectedErrorBoundary'
import { SystemAuditPage } from './SystemAuditPage'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/features/system-access/api/systemAudit', () => ({
  clearSystemAuditLogs: vi.fn(),
  getSystemAuditLog: vi.fn(),
  listSystemAuditEventOptions: vi.fn(),
  pageSystemAuditLogs: vi.fn(),
}))
vi.mock('@/features/system-access/api/users', () => ({ pageUserOptions: vi.fn() }))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const mockedUseAuth = vi.mocked(useAuth)
const mockedClearLogs = vi.mocked(clearSystemAuditLogs)
const mockedGetLog = vi.mocked(getSystemAuditLog)
const mockedListEventOptions = vi.mocked(listSystemAuditEventOptions)
const mockedPageLogs = vi.mocked(pageSystemAuditLogs)
const mockedPageUserOptions = vi.mocked(pageUserOptions)

/** 构造系统审计记录。 */
function auditLog(overrides: Partial<SystemAuditLog> = {}): SystemAuditLog {
  return {
    id: 501,
    eventType: 'USER_CREATED',
    eventName: '创建用户',
    operatorUserId: 1,
    operatorDisplaySnapshot: '管理员',
    targetType: 'USER',
    targetId: 9,
    targetDisplaySnapshot: '新成员',
    sourceIp: '127.0.0.1',
    resultStatus: 'SUCCESS',
    changeSummary: '{"after":{"displayName":"新成员"}}',
    errorSummary: null,
    occurredAt: '2026-07-13T10:00:00',
    ...overrides,
  }
}

/** 构造认证上下文，默认使用超级管理员。 */
function authValue(
  roles = ['super_admin'],
  permissions = ['system:audit:read', 'system:audit:clear', 'system:user:read-options'],
) {
  return {
    identity: {
      token: null,
      user: { id: 1, username: 'admin', displayName: '管理员' },
      roles,
      permissions,
      mustChangePassword: false,
    },
    hasPermission: (code: string) => permissions.includes(code),
  } as unknown as ReturnType<typeof useAuth>
}

describe('SystemAuditPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseAuth.mockReturnValue(authValue())
    mockedPageLogs.mockResolvedValue({ list: [auditLog()], total: 21 })
    mockedListEventOptions.mockResolvedValue([
      { value: 'USER_CREATED', label: '创建用户' },
      { value: 'PASSWORD_CHANGED', label: '修改密码' },
    ])
    mockedPageUserOptions.mockResolvedValue({
      list: [{ id: 1, username: 'admin', displayName: '管理员' }],
      total: 1,
    })
    mockedGetLog.mockResolvedValue(auditLog())
    mockedClearLogs.mockResolvedValue(true)
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  /** 组合筛选和翻页必须使用后端 VO 字段。 */
  it('执行系统审计组合筛选与分页', async () => {
    const actor = userEvent.setup()
    render(<SystemAuditPage />)
    await waitFor(() => expect(mockedPageLogs).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
    await actor.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({ pageNo: 2, pageSize: 20 }))

    await actor.type(screen.getByRole('textbox', { name: '发生时间开始' }), '2026-07-12 10:00')
    await actor.type(screen.getByRole('textbox', { name: '发生时间结束' }), '2026-07-13 10:00')
    await actor.click(screen.getByRole('button', { name: '确定时间范围' }))
    await actor.click(screen.getByRole('combobox', { name: '操作者' }))
    await actor.click(await screen.findByRole('option', { name: 'admin（管理员）' }))
    await actor.click(screen.getByRole('combobox', { name: '事件类型' }))
    await actor.click(await screen.findByRole('option', { name: '创建用户' }))
    expect(screen.queryByLabelText('目标类型')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('目标 ID')).not.toBeInTheDocument()
    await actor.click(screen.getByRole('combobox', { name: '结果状态' }))
    await actor.click(await screen.findByRole('option', { name: '成功' }))
    await actor.click(screen.getByRole('button', { name: '查询' }))
    await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({
      pageNo: 1,
      pageSize: 20,
      startTime: '2026-07-12T10:00',
      endTime: '2026-07-13T10:00',
      operatorUserId: 1,
      eventType: 'USER_CREATED',
      resultStatus: 'SUCCESS',
    }))
  })

  /** 缺少最小用户选项权限时必须完全隐藏操作者筛选且不请求接口。 */
  it('无用户选项权限时隐藏操作者筛选', async () => {
    mockedUseAuth.mockReturnValue(authValue(['auditor'], ['system:audit:read']))
    render(<SystemAuditPage />)
    await screen.findByText('新成员')

    expect(screen.queryByRole('combobox', { name: '操作者' })).not.toBeInTheDocument()
    expect(mockedPageUserOptions).not.toHaveBeenCalled()
  })

  /** 具备权限时操作者列表仍必须等用户打开下拉后才加载。 */
  it('有用户选项权限时按需加载操作者', async () => {
    const actor = userEvent.setup()
    render(<SystemAuditPage />)
    await screen.findByText('新成员')
    expect(mockedPageUserOptions).not.toHaveBeenCalled()

    await actor.click(screen.getByRole('combobox', { name: '操作者' }))

    await waitFor(() => expect(mockedPageUserOptions).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
  })

  /** 用户自行修改密码属于稳定审计事件，列表必须显示固定中文名称。 */
  it('展示用户修改密码事件', async () => {
    mockedPageLogs.mockResolvedValue({
      list: [auditLog({ eventType: 'PASSWORD_CHANGED', eventName: '修改密码' })],
      total: 1,
    })

    render(<SystemAuditPage />)

    expect(await screen.findByText('修改密码')).toBeInTheDocument()
    expect(screen.queryByText('PASSWORD_CHANGED')).not.toBeInTheDocument()
  })

  /** 事件筛选只展示后端中文目录，并提交对应稳定值。 */
  it('从中文事件下拉选择稳定事件值', async () => {
    const actor = userEvent.setup()
    render(<SystemAuditPage />)

    await actor.click(screen.getByRole('combobox', { name: '事件类型' }))
    expect(await screen.findByRole('option', { name: '修改密码' })).toBeInTheDocument()
    await actor.click(screen.getByRole('option', { name: '创建用户' }))
    await actor.click(screen.getByRole('button', { name: '查询' }))

    await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({
      pageNo: 1,
      pageSize: 20,
      eventType: 'USER_CREATED',
    }))
  })

  /** 重置必须同步清空表单，并立即请求第一页全部记录。 */
  it('重置筛选后立即查询第一页', async () => {
    const actor = userEvent.setup()
    render(<SystemAuditPage />)
    await actor.click(screen.getByRole('combobox', { name: '事件类型' }))
    await actor.click(await screen.findByRole('option', { name: '创建用户' }))
    await actor.click(screen.getByRole('combobox', { name: '结果状态' }))
    await actor.click(await screen.findByRole('option', { name: '成功' }))
    await actor.type(screen.getByRole('textbox', { name: '发生时间开始' }), '2026-07-12 10:00')
    await actor.click(screen.getByRole('button', { name: '确定时间范围' }))
    await actor.click(screen.getByRole('button', { name: '重置' }))

    expect(screen.getByRole('textbox', { name: '发生时间开始' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: '发生时间结束' })).toHaveValue('')
    await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({ pageNo: 1, pageSize: 20 }))
  })

  /** 事件目录加载失败只使用顶部消息，不阻断审计分页或改变页面结构。 */
  it('事件目录失败时仅显示消息提示', async () => {
    mockedListEventOptions.mockRejectedValueOnce(new Error('事件目录加载失败'))
    render(<SystemAuditPage />)

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('事件目录加载失败'))
    expect(await screen.findByText('新成员')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '重新加载' })).not.toBeInTheDocument()
  })

  /** 事件目录违反 Error 契约时必须交给现有页面错误边界。 */
  it('非 Error 事件目录异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockedListEventOptions.mockRejectedValueOnce('invalid rejection')
    render(<ExpectedErrorBoundary><SystemAuditPage /></ExpectedErrorBoundary>)

    expect(await screen.findByText('TypeError:系统审计 API 边界收到非 Error 异常')).toBeInTheDocument()
    consoleError.mockRestore()
  })

  /** 详情通过独立 API 获取，并移除摘要中的凭据字段。 */
  it('展示详情与脱敏变更摘要', async () => {
    mockedGetLog.mockResolvedValue(auditLog({
      targetType: 'PROJECT',
      changeSummary: '{"displayName":"成员","temporaryPassword":"Temp-Secret","nested":{"tokenHash":"hash-value"}}',
    }))
    const actor = userEvent.setup()
    render(<SystemAuditPage />)
    await actor.click(await screen.findByRole('button', { name: '查看系统审计 501' }))
    await waitFor(() => expect(mockedGetLog).toHaveBeenCalledWith(501))
    expect(await screen.findByRole('dialog')).toHaveTextContent('系统审计详情 #501')
    expect(screen.getByRole('dialog')).toHaveTextContent('成员')
    expect(screen.getByRole('dialog')).toHaveTextContent('项目')
    expect(screen.getByRole('dialog')).toHaveTextContent('PROJECT')
    expect(screen.queryByText(/Temp-Secret|temporaryPassword|hash-value|tokenHash/)).not.toBeInTheDocument()
  })

  /** 普通角色即使拥有清空权限码也不能看到高风险入口。 */
  it('仅超级管理员显示清空入口', async () => {
    mockedUseAuth.mockReturnValue(authValue(['auditor']))
    render(<SystemAuditPage />)
    await screen.findByText('新成员')
    expect(screen.queryByRole('button', { name: '清空系统审计' })).not.toBeInTheDocument()
  })

  /** 清空必须在 AlertDialog 中提交当前密码，成功后刷新分页。 */
  it('二次认证清空系统审计并刷新', async () => {
    const actor = userEvent.setup()
    render(<SystemAuditPage />)
    await screen.findByText('新成员')
    await actor.click(screen.getByRole('button', { name: '清空系统审计' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('该操作不会清空 MCP 审计')
    expect(screen.getByRole('button', { name: '确认清空' })).toBeDisabled()
    await actor.type(screen.getByLabelText('当前密码'), 'Current-Password')
    await actor.click(screen.getByRole('button', { name: '确认清空' }))
    await waitFor(() => expect(mockedClearLogs).toHaveBeenCalledWith({ currentPassword: 'Current-Password' }))
    await waitFor(() => expect(mockedPageLogs).toHaveBeenCalledTimes(2))
  })

  /** 非第一页清空后必须回到第一页读取新的清空事件。 */
  it('从非第一页清空后请求第一页', async () => {
    const actor = userEvent.setup()
    render(<SystemAuditPage />)
    await screen.findByText('新成员')
    await actor.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({ pageNo: 2, pageSize: 20 }))

    await actor.click(screen.getByRole('button', { name: '清空系统审计' }))
    await actor.type(screen.getByLabelText('当前密码'), 'Current-Password')
    await actor.click(screen.getByRole('button', { name: '确认清空' }))

    await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({ pageNo: 1, pageSize: 20 }))
    expect(await screen.findByText('共 21 条，第 1 / 2 页')).toBeInTheDocument()
  })

  /** 清空失败必须留在 AlertDialog 内展示服务端错误。 */
  it('在清空确认框内展示写操作失败', async () => {
    const actor = userEvent.setup()
    mockedClearLogs.mockRejectedValueOnce(new Error('当前密码错误'))
    render(<SystemAuditPage />)
    await screen.findByText('新成员')

    await actor.click(screen.getByRole('button', { name: '清空系统审计' }))
    await actor.type(screen.getByLabelText('当前密码'), 'Wrong-Password')
    await actor.click(screen.getByRole('button', { name: '确认清空' }))

    const alertDialog = screen.getByRole('alertdialog')
    expect(await within(alertDialog).findByText('当前密码错误')).toBeInTheDocument()
  })

  /** API 违反 Error 契约时必须抛给页面边界，不能展示默认伪错误。 */
  it('非 Error 审计 API 异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockedPageLogs.mockRejectedValueOnce('invalid rejection')
    render(<ExpectedErrorBoundary><SystemAuditPage /></ExpectedErrorBoundary>)

    expect(await screen.findByText('TypeError:系统审计 API 边界收到非 Error 异常')).toBeInTheDocument()
    expect(screen.queryByText('加载系统审计失败')).not.toBeInTheDocument()
    consoleError.mockRestore()
  })
})
