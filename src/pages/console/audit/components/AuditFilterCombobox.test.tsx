/**
 * Audit Log 远程组合框交互测试。
 *
 * 测试只观察用户可见选项和父组件收到的完整候选，避免把异步请求细节泄漏到
 * 页面状态契约中。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuditFilterOption } from '@/features/ai-config/types'
import { pageAuditFilterOptions } from '@/features/ai-config/api/auditLogs'
import { AuditFilterCombobox } from './AuditFilterCombobox'

vi.mock('@/features/ai-config/api/auditLogs', () => ({
  pageAuditFilterOptions: vi.fn(),
}))

const mockedPageAuditFilterOptions = vi.mocked(pageAuditFilterOptions)

describe('AuditFilterCombobox', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    mockedPageAuditFilterOptions.mockReset()
  })

  it('只允许选择候选并回传完整选项', async () => {
    const user = userEvent.setup()
    const option: AuditFilterOption = { value: 'gateway', label: '网关项目（gateway）' }
    mockedPageAuditFilterOptions.mockResolvedValue({ list: [option], total: 1 })
    const onValueChange = vi.fn()

    render(
      <AuditFilterCombobox
        field="project"
        label="项目"
        emptyLabel="全部项目"
        value={null}
        onValueChange={onValueChange}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: '项目' }))
    await user.click(await screen.findByRole('option', { name: option.label }))

    expect(onValueChange).toHaveBeenCalledWith(option)
  })

  it('候选请求失败后支持显式重试', async () => {
    const user = userEvent.setup()
    const option: AuditFilterOption = { value: 'gateway', label: '网关项目（gateway）' }
    mockedPageAuditFilterOptions
      .mockRejectedValueOnce(new Error('候选服务不可用'))
      .mockResolvedValueOnce({ list: [option], total: 1 })

    render(
      <AuditFilterCombobox
        field="project"
        label="项目"
        emptyLabel="全部项目"
        value={null}
        onValueChange={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: '项目' }))
    await user.click(await screen.findByRole('button', { name: '重试' }))

    expect(await screen.findByRole('option', { name: option.label })).toBeInTheDocument()
    expect(mockedPageAuditFilterOptions).toHaveBeenCalledTimes(2)
  })

  it('清除按钮位于触发器内部并回传空值', async () => {
    const user = userEvent.setup()
    const option: AuditFilterOption = { value: 'gateway', label: '网关项目（gateway）' }
    const onValueChange = vi.fn()

    render(
      <AuditFilterCombobox
        field="project"
        label="项目"
        emptyLabel="全部项目"
        value={option}
        onValueChange={onValueChange}
      />,
    )

    const trigger = screen.getByRole('combobox', { name: '项目' })
    const clear = screen.getByRole('button', { name: '清空项目' })
    expect(trigger.parentElement).toContainElement(clear)

    await user.click(clear)

    expect(onValueChange).toHaveBeenCalledWith(null)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })
})
