/**
 * Skill 配置 API。
 *
 * Skill 是返回给客户端阅读的提示词、SOP、工作流或知识内容，不在前端直接执行。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiSkill,
  AiSkillCreateRequest,
  AiSkillPageRequest,
  AiSkillUpdateRequest,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

/**
 * 分页查询 Skill。
 */
export function pageSkills(query: AiSkillPageRequest): Promise<PageResult<AiSkill>> {
  return apiGet('/admin/ai/skills/page', query)
}

/**
 * 查询 Skill 详情。
 */
export function getSkill(id: number): Promise<AiSkill> {
  return apiGet('/admin/ai/skills/get', { id })
}

/**
 * 创建 Skill。
 */
export function createSkill(body: AiSkillCreateRequest): Promise<number> {
  return apiPost('/admin/ai/skills/create', body)
}

/**
 * 更新 Skill。
 */
export function updateSkill(body: AiSkillUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/skills/update', body)
}

/**
 * 更新 Skill 状态。
 */
export function updateSkillStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/skills/update-status', body)
}
