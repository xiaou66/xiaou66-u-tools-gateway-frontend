/**
 * Audit Log 候选 API 契约测试。
 *
 * 锁定审计专用候选端点和联动查询参数，防止页面回退调用资源管理接口。
 */
import { describe, expect, it, vi } from 'vitest'
import { apiGet } from '@/shared/api/http'
import * as auditLogsApi from './auditLogs'

vi.mock('@/shared/api/http', () => ({
  apiGet: vi.fn(),
}))

describe('Audit Log 筛选候选 API', () => {
  /** Scenario 候选必须通过审计端点并携带 Project 历史 key。 */
  it('按字段和联动条件请求候选', async () => {
    vi.mocked(apiGet).mockResolvedValue({ list: [], total: 0 })

    await auditLogsApi.pageAuditFilterOptions({
      field: 'scenario',
      keyword: '编程',
      projectKey: 'gateway',
      pageNo: 2,
      pageSize: 20,
    })

    expect(apiGet).toHaveBeenCalledWith('/admin/ai/audit-logs/filter-options', {
      field: 'scenario',
      keyword: '编程',
      projectKey: 'gateway',
      pageNo: 2,
      pageSize: 20,
    })
  })
})
