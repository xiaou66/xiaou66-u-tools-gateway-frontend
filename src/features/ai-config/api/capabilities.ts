/**
 * Capability 配置 API。
 *
 * Capability 是统一能力包，前端通过它维护本体信息和资源绑定关系。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiCapability,
  AiCapabilityCreateRequest,
  AiCapabilityPageRequest,
  AiCapabilityUpdateRequest,
  CapabilityResourceRelation,
  CapabilityResourceType,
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

/**
 * 查询能力资源关系。
 */
export function listCapabilityResources(capabilityId: number): Promise<CapabilityResourceRelation[]> {
  return apiGet('/admin/ai/capabilities/resources/list', { capabilityId })
}

/**
 * 实时绑定能力资源。
 */
export function bindCapabilityResource(body: {
  capabilityId: number
  resourceType: CapabilityResourceType
  resourceId: number
}): Promise<boolean> {
  return apiPost('/admin/ai/capabilities/resources/bind', body)
}

/**
 * 实时解绑能力资源。
 */
export function unbindCapabilityResource(body: {
  capabilityId: number
  resourceType: CapabilityResourceType
  resourceId: number
}): Promise<boolean> {
  return apiDelete('/admin/ai/capabilities/resources/unbind', { body })
}

/**
 * 更新能力 Skill 资源排序。
 */
export function updateCapabilityResourcePriority(body: {
  capabilityId: number
  resourceType: 'SKILL'
  items: Array<{ resourceId: number; priority: number }>
}): Promise<boolean> {
  return apiPut('/admin/ai/capabilities/resources/priority', body)
}
