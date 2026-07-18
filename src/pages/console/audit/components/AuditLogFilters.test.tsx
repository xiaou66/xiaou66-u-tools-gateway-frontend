/**
 * Audit Log 筛选器控件映射测试。
 *
 * 锁定资源字段使用远程组合框、稳定枚举使用中文下拉，避免页面回退到自由文本
 * 或把后端英文枚举直接暴露给用户。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pageAuditFilterOptions } from '@/features/ai-config/api/auditLogs'
import { AuditLogFilters } from './AuditLogFilters'

vi.mock('@/features/ai-config/api/auditLogs', () => ({
  pageAuditFilterOptions: vi.fn(),
}))

describe('AuditLogFilters', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: false,
      media: '(min-width: 1024px)',
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    vi.mocked(pageAuditFilterOptions).mockResolvedValue({ list: [], total: 0 })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('资源字段使用可搜索组合框并显示中文稳定枚举', () => {
    render(<AuditLogFilters value={{}} onSubmit={vi.fn()} />)

    expect(screen.getByRole('combobox', { name: '项目' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '场景' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Token ID' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'MCP Server' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '工具名称' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '工具来源' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '结果状态' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Project' })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Scenario' })).not.toBeInTheDocument()
  })

  it('稳定枚举下拉使用中文标签', async () => {
    const user = userEvent.setup()
    render(<AuditLogFilters value={{}} onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('combobox', { name: '工具来源' }))
    expect(screen.getByRole('option', { name: '内置工具' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '外部 MCP' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('combobox', { name: '结果状态' }))
    expect(screen.getByRole('option', { name: '成功' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '失败' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '结果未知' })).toBeInTheDocument()
  })
})
