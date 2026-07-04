/**
 * Skill 页面展示文案。
 *
 * 这些标签用于 Source、Entry 和 InstalledSkill 列表展示，避免页面层散落状态文案。
 */
import type { SkillOriginType, SkillSourceUpdateStatus } from '@/features/ai-config/types'

/**
 * Skill Source 更新状态展示文案。
 */
export const SKILL_SOURCE_STATUS_LABELS: Record<SkillSourceUpdateStatus, string> = {
  CURRENT: '最新',
  WARNING: '有警告',
  INVALID: '无效',
  CHECK_FAILED: '检查失败',
  VALID: '有效',
  DUPLICATE: '重复',
  UPDATE_AVAILABLE: '有更新',
  CONFLICT: '冲突',
  UPSTREAM_REMOVED: '远端删除',
}

/**
 * 运行态 Skill 来源展示文案。
 */
export const SKILL_ORIGIN_LABELS: Record<SkillOriginType, string> = {
  SYNCED: '同步',
  CUSTOM: '自建',
}
