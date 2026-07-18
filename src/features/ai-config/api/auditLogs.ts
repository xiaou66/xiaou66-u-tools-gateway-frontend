/**
 * Audit Log 管理 API。
 *
 * 仅消费后端安全摘要响应，列表筛选和分页均由服务端执行，避免浏览器加载完整
 * 审计数据或接触 Token 凭证字段。
 */
import type {
  AuditFilterOption,
  AuditFilterOptionsRequest,
  AuditLog,
  AuditLogPageRequest,
} from '@/features/ai-config/types'
import { apiGet } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'

/** 查询审计日志分页。 */
export function pageAuditLogs(query: AuditLogPageRequest): Promise<PageResult<AuditLog>> {
  return apiGet('/admin/ai/audit-logs/page', query)
}

/** 按审计历史查询资源筛选候选。 */
export function pageAuditFilterOptions(
  query: AuditFilterOptionsRequest,
): Promise<PageResult<AuditFilterOption>> {
  return apiGet('/admin/ai/audit-logs/filter-options', query)
}

/** 获取单条只读审计详情。 */
export function getAuditLog(id: number): Promise<AuditLog> {
  return apiGet('/admin/ai/audit-logs/get', { id })
}
