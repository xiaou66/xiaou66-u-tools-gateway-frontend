/**
 * Capability 配置 API。
 *
 * Capability 是统一能力索引，前端通过它维护类型、引用对象和风险等级。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiCapability,
  AiCapabilityCreateRequest,
  AiCapabilityPageRequest,
  AiCapabilityUpdateRequest,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

/**
 * 分页查询 Capability。
 */
export function pageCapabilities(query: AiCapabilityPageRequest): Promise<PageResult<AiCapability>> {
  return apiGet('/admin/ai/capabilities/page', query)
}

/**
 * 查询 Capability 详情。
 */
export function getCapability(id: number): Promise<AiCapability> {
  return apiGet('/admin/ai/capabilities/get', { id })
}

/**
 * 创建 Capability。
 */
export function createCapability(body: AiCapabilityCreateRequest): Promise<number> {
  return apiPost('/admin/ai/capabilities/create', body)
}

/**
 * 更新 Capability。
 */
export function updateCapability(body: AiCapabilityUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/capabilities/update', body)
}

/**
 * 更新 Capability 状态。
 */
export function updateCapabilityStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/capabilities/update-status', body)
}
