/**
 * Scenario 配置 API。
 *
 * Scenario 是研发任务场景配置，页面层只通过这里访问后端接口。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiScenario,
  AiScenarioCreateRequest,
  AiScenarioPageRequest,
  AiScenarioUpdateRequest,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

/**
 * 分页查询 Scenario。
 */
export function pageScenarios(query: AiScenarioPageRequest): Promise<PageResult<AiScenario>> {
  return apiGet('/admin/ai/scenarios/page', query)
}

/**
 * 查询 Scenario 详情。
 */
export function getScenario(id: number): Promise<AiScenario> {
  return apiGet('/admin/ai/scenarios/get', { id })
}

/**
 * 创建 Scenario。
 */
export function createScenario(body: AiScenarioCreateRequest): Promise<number> {
  return apiPost('/admin/ai/scenarios/create', body)
}

/**
 * 更新 Scenario。
 */
export function updateScenario(body: AiScenarioUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/scenarios/update', body)
}

/**
 * 更新 Scenario 状态。
 */
export function updateScenarioStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/scenarios/update-status', body)
}
