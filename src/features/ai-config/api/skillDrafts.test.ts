/**
 * Skill 草稿发布 API 契约测试。
 *
 * 发布权限必须能按运行态 Skill 直接发布已有活跃草稿，不能先调用需要编辑
 * 权限的草稿创建端点。
 */
import { describe, expect, it, vi } from 'vitest'
import { apiPost } from '@/shared/api/http'
import * as skillDraftsApi from './skillDrafts'

vi.mock('@/shared/api/http', () => ({
  apiDelete: vi.fn(),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPut: vi.fn(),
}))

describe('Skill 活跃草稿发布 API', () => {
  /** publish-only 动作只提交 installedSkillId，不获取或创建 draftId。 */
  it('调用按运行态 Skill 发布活跃草稿端点', async () => {
    const api = skillDraftsApi as typeof skillDraftsApi & {
      publishActiveSkillDraft?: (installedSkillId: number) => Promise<number>
    }
    expect(api.publishActiveSkillDraft).toBeTypeOf('function')
    if (!api.publishActiveSkillDraft) return

    vi.mocked(apiPost).mockResolvedValue(3)
    await api.publishActiveSkillDraft(7)

    expect(apiPost).toHaveBeenCalledWith('/admin/ai/skill-drafts/publish-active?installedSkillId=7')
  })
})
