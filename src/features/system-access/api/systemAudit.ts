/**
 * 系统操作审计后台 API。
 *
 * 该模块与 MCP 调用审计完全分离；清空仅映射需要当前密码的高风险接口，
 * 页面必须另行提供二次确认，且不能在此隐藏失败。
 */
import { apiDelete, apiGet } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  SystemAuditClearRequest,
  SystemAuditEventOption,
  SystemAuditLog,
  SystemAuditPageRequest,
} from '../types'

/** 系统审计后台接口固定前缀。 */
const SYSTEM_AUDIT_API_PREFIX = '/admin/system/audit-logs'

/** 按组合条件分页查询系统审计。 */
export function pageSystemAuditLogs(request: SystemAuditPageRequest): Promise<PageResult<SystemAuditLog>> {
  return apiGet(`${SYSTEM_AUDIT_API_PREFIX}/page`, request)
}

/** 查询完整系统审计事件目录。 */
export function listSystemAuditEventOptions(): Promise<SystemAuditEventOption[]> {
  return apiGet(`${SYSTEM_AUDIT_API_PREFIX}/event-options`)
}

/** 查询单条系统审计详情。 */
export function getSystemAuditLog(id: number): Promise<SystemAuditLog> {
  return apiGet(`${SYSTEM_AUDIT_API_PREFIX}/get`, { id })
}

/** 携带当前密码清空系统审计。 */
export function clearSystemAuditLogs(request: SystemAuditClearRequest): Promise<boolean> {
  return apiDelete(`${SYSTEM_AUDIT_API_PREFIX}/clear`, { body: request })
}
