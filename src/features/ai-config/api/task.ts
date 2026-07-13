/**
 * 控制台上下文调试 API。
 *
 * 页面通过受保护管理端点提交调试输入，确保上下文准备继续受控制台 RBAC
 * 边界约束，不复用面向客户端的运行态入口。
 */
import { apiPost } from '@/shared/api/http'
import type { PreparedTaskContext, PrepareTaskContextRequest } from '@/features/ai-config/types'

/**
 * 准备任务上下文。
 */
export function prepareTaskContext(body: PrepareTaskContextRequest): Promise<PreparedTaskContext> {
  return apiPost('/admin/ai/context-debug/prepare', body)
}
