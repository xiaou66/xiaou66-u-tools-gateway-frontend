/**
 * Skill Runtime API。
 *
 * 主要供调试界面或本地 Runtime 集成验证使用；Manifest 不内联文件内容。
 */
import { apiGet, apiPost } from '@/shared/api/http'
import type { SkillRuntimeManifest } from '@/features/ai-config/types'

/**
 * 获取 Runtime Manifest。
 */
export function getSkillRuntimeManifest(contextId: string): Promise<SkillRuntimeManifest> {
  return apiGet('/app/ai/skill-runtime/manifest', { contextId })
}

/**
 * 上报 Runtime 审计事件。
 */
export function auditSkillRuntime(body: { eventType: string; contextId?: string; detailJson?: string }): Promise<boolean> {
  return apiPost('/app/ai/skill-runtime/audit', body)
}
