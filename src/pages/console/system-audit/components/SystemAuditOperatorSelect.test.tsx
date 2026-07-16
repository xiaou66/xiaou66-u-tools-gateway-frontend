/**
 * 系统审计操作者远程下拉测试。
 *
 * 该文件锁定按需加载、搜索防抖、旧响应隔离、滚动分页、去重和失败重试，
 * 防止远程列表在快速输入或不完整分页响应下提交错误用户。
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { pageUserOptions } from '@/features/system-access/api/users'
import type { SystemUserOption } from '@/features/system-access/types'
import type { PageResult } from '@/shared/api/types'
import { SystemAuditOperatorSelect } from './SystemAuditOperatorSelect'

vi.mock('@/features/system-access/api/users', () => ({ pageUserOptions: vi.fn() }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

const mockedPageUserOptions = vi.mocked(pageUserOptions)

/** 创建稳定用户选项。 */
function option(id: number, username = `user${id}`, displayName = `用户${id}`): SystemUserOption {
  return { id, username, displayName }
}

/** 创建由测试显式控制完成时机的 Promise。 */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve
    reject = promiseReject
  })
  return { promise, resolve, reject }
}

/** 渲染默认未选择的操作者下拉。 */
function renderSelect(onContractError = vi.fn(), resetVersion = 0) {
  return render(
    <SystemAuditOperatorSelect
      value={null}
      resetVersion={resetVersion}
      onValueChange={vi.fn()}
      onContractError={onContractError}
    />,
  )
}

describe('SystemAuditOperatorSelect', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedPageUserOptions.mockReset()
    mockedPageUserOptions.mockResolvedValue({ list: [option(1, 'admin', '管理员')], total: 1 })
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
  })

  afterEach(() => vi.useRealTimers())

  /** 首次打开前不得请求，打开后固定读取首 20 条。 */
  it('首次打开才加载首20条', async () => {
    const actor = userEvent.setup()
    renderSelect()
    expect(mockedPageUserOptions).not.toHaveBeenCalled()

    await actor.click(screen.getByRole('combobox', { name: '操作者' }))

    await waitFor(() => expect(mockedPageUserOptions).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
    expect(await screen.findByText('admin（管理员）')).toBeInTheDocument()
  })

  /** 搜索词必须等待 300ms，且请求同时匹配用户名和显示名称。 */
  it('输入停止300ms后搜索', async () => {
    const actor = userEvent.setup()
    renderSelect()
    await actor.click(screen.getByRole('combobox', { name: '操作者' }))
    await screen.findByText('admin（管理员）')
    mockedPageUserOptions.mockClear()
    vi.useFakeTimers()

    fireEvent.change(screen.getByPlaceholderText('搜索用户名或显示名称'), { target: { value: '成员' } })
    await act(async () => vi.advanceTimersByTimeAsync(299))
    expect(mockedPageUserOptions).not.toHaveBeenCalledWith(expect.objectContaining({ keyword: '成员' }))
    await act(async () => vi.advanceTimersByTimeAsync(1))

    expect(mockedPageUserOptions).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20, keyword: '成员' })
  })

  /** 后到的旧关键词响应不能覆盖当前关键词结果。 */
  it('忽略过期搜索响应', async () => {
    const actor = userEvent.setup()
    const oldRequest = deferred<PageResult<SystemUserOption>>()
    const currentRequest = deferred<PageResult<SystemUserOption>>()
    mockedPageUserOptions
      .mockResolvedValueOnce({ list: [], total: 0 })
      .mockReturnValueOnce(oldRequest.promise)
      .mockReturnValueOnce(currentRequest.promise)
    renderSelect()
    await actor.click(screen.getByRole('combobox', { name: '操作者' }))
    await waitFor(() => expect(mockedPageUserOptions).toHaveBeenCalledTimes(1))
    vi.useFakeTimers()

    fireEvent.change(screen.getByPlaceholderText('搜索用户名或显示名称'), { target: { value: '旧' } })
    await act(async () => vi.advanceTimersByTimeAsync(300))
    fireEvent.change(screen.getByPlaceholderText('搜索用户名或显示名称'), { target: { value: '新' } })
    await act(async () => vi.advanceTimersByTimeAsync(300))
    currentRequest.resolve({ list: [option(2, 'new', '新结果')], total: 1 })
    await act(async () => Promise.resolve())
    oldRequest.resolve({ list: [option(3, 'old', '旧结果')], total: 1 })
    await act(async () => Promise.resolve())

    expect(screen.getByText('new（新结果）')).toBeInTheDocument()
    expect(screen.queryByText('old（旧结果）')).not.toBeInTheDocument()
  })

  /** 滚动到底部加载下一页，并按用户 ID 保留首次出现项。 */
  it('滚动分页并去重用户', async () => {
    const actor = userEvent.setup()
    const firstPage = Array.from({ length: 20 }, (_, index) => option(index + 1))
    mockedPageUserOptions
      .mockResolvedValueOnce({ list: firstPage, total: 21 })
      .mockResolvedValueOnce({ list: [option(20), option(21, 'last', '最后用户')], total: 21 })
    renderSelect()
    await actor.click(screen.getByRole('combobox', { name: '操作者' }))
    const list = await screen.findByRole('listbox', { name: '操作者选项' })
    await screen.findByText('user20（用户20）')
    Object.defineProperties(list, {
      scrollHeight: { configurable: true, value: 400 },
      scrollTop: { configurable: true, value: 200 },
      clientHeight: { configurable: true, value: 200 },
    })

    fireEvent.scroll(list)

    expect(await screen.findByText('last（最后用户）')).toBeInTheDocument()
    expect(screen.getAllByText('user20（用户20）')).toHaveLength(1)
    expect(mockedPageUserOptions).toHaveBeenLastCalledWith({ pageNo: 2, pageSize: 20 })
    fireEvent.scroll(list)
    expect(mockedPageUserOptions).toHaveBeenCalledTimes(2)
  })

  /** 分页失败保留已加载项，重新打开时只重试失败页。 */
  it('分页失败后重新打开自动重试', async () => {
    const actor = userEvent.setup()
    const firstPage = Array.from({ length: 20 }, (_, index) => option(index + 1))
    mockedPageUserOptions
      .mockResolvedValueOnce({ list: firstPage, total: 21 })
      .mockRejectedValueOnce(new Error('用户选项加载失败'))
      .mockResolvedValueOnce({ list: [option(21, 'retry', '重试成功')], total: 21 })
    renderSelect()
    const trigger = screen.getByRole('combobox', { name: '操作者' })
    await actor.click(trigger)
    const list = await screen.findByRole('listbox', { name: '操作者选项' })
    await screen.findByText('user20（用户20）')
    Object.defineProperties(list, {
      scrollHeight: { configurable: true, value: 400 },
      scrollTop: { configurable: true, value: 200 },
      clientHeight: { configurable: true, value: 200 },
    })
    fireEvent.scroll(list)
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('用户选项加载失败'))
    expect(screen.getByText('user1（用户1）')).toBeInTheDocument()

    await actor.click(trigger)
    await actor.click(trigger)

    expect(await screen.findByText('retry（重试成功）')).toBeInTheDocument()
    expect(mockedPageUserOptions).toHaveBeenLastCalledWith({ pageNo: 2, pageSize: 20 })
  })

  /** 非 Error 拒绝必须转换为固定契约错误交给页面边界。 */
  it('将非Error拒绝交给页面错误边界', async () => {
    const actor = userEvent.setup()
    const onContractError = vi.fn()
    mockedPageUserOptions.mockRejectedValueOnce('invalid rejection')
    renderSelect(onContractError)

    await actor.click(screen.getByRole('combobox', { name: '操作者' }))

    await waitFor(() => expect(onContractError).toHaveBeenCalledWith(
      new TypeError('用户选项 API 边界收到非 Error 异常'),
    ))
  })
})
