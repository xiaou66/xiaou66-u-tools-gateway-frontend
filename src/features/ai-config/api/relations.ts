/**
 * AI 配置关系 API。
 *
 * 关系 API 保留项目场景批量保存能力，并为场景能力关系提供单项实时保存接口。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type {
  ProjectScenarioBindRequest,
  ProjectScenarioRelation,
  ProjectScenarioSyncRequest,
  ScenarioCapabilityBindRequest,
  ScenarioCapabilityPriorityUpdateRequest,
  ScenarioCapabilityRelation,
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
 * 实时更新 Scenario 和 Capability 关系 priority。
 */
export function updateScenarioCapabilityPriority(body: ScenarioCapabilityPriorityUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/scenarios/capabilities/priority', body)
}
