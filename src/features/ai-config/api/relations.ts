/**
 * AI 配置关系 API。
 *
 * 关系 API 同时保留单项绑定接口和抽屉批量差异保存接口。页面层负责维护
 * 临时选择状态，API 层只表达后端契约。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type {
  ProjectScenarioBindRequest,
  ProjectScenarioRelation,
  ProjectScenarioSyncRequest,
  ScenarioCapabilityBindRequest,
  ScenarioCapabilityRelation,
  ScenarioCapabilitySyncRequest,
} from '@/features/ai-config/types'

/**
 * 绑定 Project 和 Scenario。
 */
export function bindProjectScenario(body: ProjectScenarioBindRequest): Promise<boolean> {
  return apiPost('/admin/ai/projects/scenarios/bind', body)
}

/**
 * 解绑 Project 和 Scenario。
 */
export function unbindProjectScenario(body: ProjectScenarioBindRequest): Promise<boolean> {
  return apiDelete('/admin/ai/projects/scenarios/unbind', body)
}

/**
 * 绑定 Scenario 和 Capability。
 */
export function bindScenarioCapability(body: ScenarioCapabilityBindRequest): Promise<boolean> {
  return apiPost('/admin/ai/scenarios/capabilities/bind', body)
}

/**
 * 解绑 Scenario 和 Capability。
 */
export function unbindScenarioCapability(
  body: Pick<ScenarioCapabilityBindRequest, 'scenarioId' | 'capabilityId'>,
): Promise<boolean> {
  return apiDelete('/admin/ai/scenarios/capabilities/unbind', body)
}

/**
 * 查询 Project 已绑定的 Scenario 关系。
 */
export function listProjectScenarioRelations(projectId: number): Promise<ProjectScenarioRelation[]> {
  return apiGet('/admin/ai/projects/scenarios/list', { projectId })
}

/**
 * 按差异保存 Project 和 Scenario 关系。
 */
export function syncProjectScenarios(body: ProjectScenarioSyncRequest): Promise<boolean> {
  return apiPut('/admin/ai/projects/scenarios/sync', body)
}

/**
 * 查询 Scenario 已绑定的 Capability 关系。
 */
export function listScenarioCapabilityRelations(scenarioId: number): Promise<ScenarioCapabilityRelation[]> {
  return apiGet('/admin/ai/scenarios/capabilities/list', { scenarioId })
}

/**
 * 按差异保存 Scenario 和 Capability 关系。
 */
export function syncScenarioCapabilities(body: ScenarioCapabilitySyncRequest): Promise<boolean> {
  return apiPut('/admin/ai/scenarios/capabilities/sync', body)
}
