/**
 * Audit Log 页面测试，锁定服务端分页、组合筛选、详情深链和敏感信息边界。
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAuditLog, pageAuditFilterOptions, pageAuditLogs } from '@/features/ai-config/api/auditLogs'
import type { AuditLog } from '@/features/ai-config/types'
import { AuditLogsPage } from './AuditLogsPage'

vi.mock('@/features/ai-config/api/auditLogs', () => ({
  getAuditLog: vi.fn(),
  pageAuditFilterOptions: vi.fn(),
  pageAuditLogs: vi.fn(),
}))

const mockedGetAuditLog = vi.mocked(getAuditLog)
const mockedPageAuditFilterOptions = vi.mocked(pageAuditFilterOptions)
const mockedPageAuditLogs = vi.mocked(pageAuditLogs)

/** 构造不包含凭证正文的审计记录。 */
function auditLog(overrides: Partial<AuditLog> = {}): AuditLog {
  return {
    id: 101,
    userId: 1,
    clientType: 'CODEX',
    toolName: 'prepare_task_context',
    projectKey: 'gateway',
    scenarioKey: 'coding',
    capabilityKey: 'context',
    toolSource: 'BUILTIN',
    tokenId: 9,
    tokenDisplayName: 'Codex 本地',
    durationMs: 128,
    requestSummary: '准备编码上下文',
    requestSummaryJson: '{"keys":["projectKey","scenarioKey"]}',
    responseSummaryJson: '{"contentBlocks":1}',
    resultStatus: 'SUCCESS',
    createTime: '2026-07-12T12:00:00',
    ...overrides,
  }
}

/** 在可控的路由地址中渲染页面。 */
function renderPage(entry = '/console/audit-logs') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuditLogsPage />
    </MemoryRouter>,
  )
}

describe('AuditLogsPage', () => {
  beforeEach(() => {
    mockedPageAuditLogs.mockResolvedValue({ list: [auditLog()], total: 41 })
    mockedGetAuditLog.mockResolvedValue(auditLog())
    mockedPageAuditFilterOptions.mockResolvedValue({
      list: [{ value: 'context7', label: 'context7' }],
      total: 1,
    })
  })

  /** 翻页必须发送 pageNo，修改筛选后必须回到第一页。 */
  it('使用服务端分页且筛选后页码回到 1', async () => {
    const user = userEvent.setup()
    renderPage()

    await waitFor(() => expect(mockedPageAuditLogs).toHaveBeenLastCalledWith(expect.objectContaining({ pageNo: 1 })))
    await user.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(mockedPageAuditLogs).toHaveBeenLastCalledWith(expect.objectContaining({ pageNo: 2 })))

    await user.type(screen.getByRole('textbox', { name: '调用时间开始' }), '2026-07-12 10:00')
    await user.type(screen.getByRole('textbox', { name: '调用时间结束' }), '2026-07-13 10:00')
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    await user.click(screen.getByRole('combobox', { name: '工具名称' }))
    await user.click(await screen.findByRole('option', { name: 'context7' }))
    await user.click(screen.getByRole('button', { name: '查询' }))
    await waitFor(() => expect(mockedPageAuditLogs).toHaveBeenLastCalledWith(expect.objectContaining({
      pageNo: 1,
      startTime: '2026-07-12T10:00',
      endTime: '2026-07-13T10:00',
      toolName: 'context7',
    })))

    await user.click(screen.getByRole('button', { name: '重置' }))
    expect(screen.getByRole('textbox', { name: '调用时间开始' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: '调用时间结束' })).toHaveValue('')
  })

  /** 表格行和 auditId 深链都能打开同一个只读详情抽屉。 */
  it('支持列表详情和 auditId 深链', async () => {
    const user = userEvent.setup()
    const view = renderPage()

    await user.click(await screen.findByRole('button', { name: '查看审计 101' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('准备编码上下文')
    view.unmount()

    renderPage('/console/audit-logs?auditId=101')
    await waitFor(() => expect(mockedGetAuditLog).toHaveBeenCalledWith(101))
    expect(await screen.findByRole('dialog')).toHaveTextContent('审计详情 #101')
  })

  /** 页面不得出现 Token 明文前缀或后端内部哈希字段。 */
  it('不展示敏感 Token 内容', async () => {
    mockedPageAuditLogs.mockResolvedValue({
      list: [auditLog({
        durationMs: null,
        requestSummaryJson: '{"token":"uai_mcp_secret","tokenHash":"abc"}',
      })],
      total: 1,
    })
    renderPage()

    await screen.findByText('prepare_task_context')
    expect(screen.queryByText(/uai_mcp_/)).not.toBeInTheDocument()
    expect(screen.queryByText(/tokenHash/)).not.toBeInTheDocument()
    expect(screen.queryByText('null ms')).not.toBeInTheDocument()
  })
})
