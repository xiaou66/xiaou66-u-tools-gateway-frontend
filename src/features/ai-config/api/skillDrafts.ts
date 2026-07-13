/**
 * Skill 编辑和草稿 API。
 *
 * SYNCED Skill 只能保存已有文本文件 override；CUSTOM Skill 通过 draft/publish
 * 生成新的运行态快照。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type {
  CreateSkillDraftRequest,
  DeleteSkillDraftFileRequest,
  InstalledSkill,
  UpdateInstalledSkillFileRequest,
  UpsertSkillDraftFileRequest,
} from '@/features/ai-config/types'

/**
 * 查询运行态 Skill 列表。
 */
export function listInstalledSkills(): Promise<InstalledSkill[]> {
  return apiGet('/admin/ai/installed-skills/list')
}

/**
 * 保存同步 Skill 的已有文本文件覆盖。
 */
export function updateInstalledSkillFile(body: UpdateInstalledSkillFileRequest): Promise<boolean> {
  return apiPut('/admin/ai/installed-skills/files/update', body)
}

/**
 * 创建或复用自建 Skill 草稿。
 */
export function createSkillDraft(body: CreateSkillDraftRequest): Promise<number> {
  return apiPost('/admin/ai/skill-drafts/create', body)
}

/**
 * 新增或修改草稿文件。
 */
export function upsertSkillDraftFile(body: UpsertSkillDraftFileRequest): Promise<boolean> {
  return apiPut('/admin/ai/skill-drafts/files/upsert', body)
}

/**
 * 标记删除草稿文件。
 */
export function deleteSkillDraftFile(body: DeleteSkillDraftFileRequest): Promise<boolean> {
  return apiDelete('/admin/ai/skill-drafts/files/delete', { body })
}

/**
 * 发布草稿并生成新快照。
 */
export function publishSkillDraft(draftId: number): Promise<number> {
  return apiPost(`/admin/ai/skill-drafts/publish?draftId=${draftId}`)
}

/**
 * 按运行态 Skill 发布已有活跃草稿，供仅具备发布权限的操作入口使用。
 */
export function publishActiveSkillDraft(installedSkillId: number): Promise<number> {
  return apiPost(`/admin/ai/skill-drafts/publish-active?installedSkillId=${installedSkillId}`)
}
