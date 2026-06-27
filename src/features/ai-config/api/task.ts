/**
 * 任务上下文 API。
 *
 * 该接口面向客户端运行态调试，页面只负责提交输入和展示后端返回的上下文。
 */
import { apiPost } from '@/shared/api/http'
import type { PreparedTaskContext, PrepareTaskContextRequest } from '@/features/ai-config/types'

/**
 * 准备任务上下文。
 */
export function prepareTaskContext(body: PrepareTaskContextRequest): Promise<PreparedTaskContext> {
  return apiPost('/app/ai/task/prepare-context', body)
}
