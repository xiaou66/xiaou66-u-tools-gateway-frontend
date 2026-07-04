/**
 * Skill Source API。
 *
 * 负责导入 GitHub Skill 仓库、检查更新、应用更新和回退运行态版本。
 */
import { apiGet, apiPost } from '@/shared/api/http'
import type {
  ApplySkillSourceUpdateRequest,
  ImportGithubSkillSourceRequest,
  RollbackSkillSourceRequest,
  SkillEntry,
  SkillSource,
  SkillSourceDiff,
} from '@/features/ai-config/types'

/**
 * 导入公开 GitHub Skill Source。
 */
export function importGithubSkillSource(body: ImportGithubSkillSourceRequest): Promise<number> {
  return apiPost('/admin/ai/skill-sources/import-github', body)
}

/**
 * 查询 Skill Source 详情。
 */
export function getSkillSource(id: number): Promise<SkillSource> {
  return apiGet('/admin/ai/skill-sources/get', { id })
}

/**
 * 查询 Skill Source 列表。
 */
export function listSkillSources(): Promise<SkillSource[]> {
  return apiGet('/admin/ai/skill-sources/list')
}

/**
 * 查询 Skill Source 下的 Skill Entry 列表。
 */
export function listSkillSourceEntries(sourceId: number): Promise<SkillEntry[]> {
  return apiGet('/admin/ai/skill-sources/entries', { sourceId })
}

/**
 * 检查 Skill Source 更新。
 */
export function checkSkillSourceUpdate(sourceId: number): Promise<SkillSourceDiff> {
  return apiPost(`/admin/ai/skill-sources/check-update?sourceId=${sourceId}`)
}

/**
 * 应用选中的 Skill Entry 更新。
 */
export function applySkillSourceUpdate(body: ApplySkillSourceUpdateRequest): Promise<boolean> {
  return apiPost('/admin/ai/skill-sources/apply-update', body)
}

/**
 * 回退运行态 Skill 到上一版。
 */
export function rollbackSkillSource(body: RollbackSkillSourceRequest): Promise<boolean> {
  return apiPost('/admin/ai/skill-sources/rollback', body)
}
