/**
 * AI 配置关系 API。
 *
 * 第一版只维护 Project-Scenario 和 Scenario-Capability 绑定关系，不在前端
 * 做关系列表缓存，提交成功后由页面重新加载资源数据。
 */
import { apiDelete, apiPost } from '@/shared/api/http'
import type { ProjectScenarioBindRequest, ScenarioCapabilityBindRequest } from '@/features/ai-config/types'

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
