/**
 * Project 配置 API。
 *
 * 该文件只描述 Project 后端接口，不处理页面状态，方便多个页面或弹窗复用。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiProject,
  AiProjectCreateRequest,
  AiProjectPageRequest,
  AiProjectUpdateRequest,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

/**
 * 分页查询 Project。
 */
export function pageProjects(query: AiProjectPageRequest): Promise<PageResult<AiProject>> {
  return apiGet('/admin/ai/projects/page', query)
}

/**
 * 查询 Project 详情。
 */
export function getProject(id: number): Promise<AiProject> {
  return apiGet('/admin/ai/projects/get', { id })
}

/**
 * 创建 Project。
 */
export function createProject(body: AiProjectCreateRequest): Promise<number> {
  return apiPost('/admin/ai/projects/create', body)
}

/**
 * 更新 Project。
 */
export function updateProject(body: AiProjectUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/projects/update', body)
}

/**
 * 更新 Project 状态。
 */
export function updateProjectStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/projects/update-status', body)
}
