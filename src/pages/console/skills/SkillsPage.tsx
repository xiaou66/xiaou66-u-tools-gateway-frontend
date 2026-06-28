/**
 * Skill 配置页面。
 *
 * Skill 是返回给客户端阅读的提示词、SOP、工作流或知识内容。该页面只维护
 * 文档型能力内容，不负责执行外部工具调用。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { createSkill, pageSkills, updateSkill, updateSkillStatus } from '@/features/ai-config/api/skills'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type { AiSkill, CommonStatus, SkillType } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import type { PageResult } from '@/shared/api/types'
import { SkillDialog, type SkillForm } from './components/SkillDialog'
import { SkillTable } from './components/SkillTable'
import { SkillToolbar } from './components/SkillToolbar'

const PAGE_SIZE = 10

const emptyForm: SkillForm = {
  key: '',
  name: '',
  type: 'PROMPT',
  version: '1.0.0',
  content: '',
  contentFormat: 'MARKDOWN',
  tagNames: [],
  techStackNames: [],
}

/**
 * 渲染 Skill 配置页。
 */
export function SkillsPage() {
  const [pageNo] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [type, setType] = useState<SkillType | undefined>()
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [data, setData] = useState<PageResult<AiSkill>>({ list: [], total: 0 })
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<SkillForm>(emptyForm)

  const loadData = useCallback(async () => {
    setError('')
    try {
      setData(await pageSkills({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, type, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载技能失败')
    }
  }, [keyword, pageNo, status, type])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openEditDialog = (skill: AiSkill) => {
    setForm({ ...skill, tagNames: skill.tagNames || [], techStackNames: skill.techStackNames || [] })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (form.id) {
      await updateSkill({ ...form, id: form.id })
    } else {
      await createSkill(form)
    }
    setDialogOpen(false)
    await loadData()
  }

  const toggleStatus = async (skill: AiSkill) => {
    await updateSkillStatus({ id: skill.id, status: skill.status === STATUS_ENABLE ? STATUS_DISABLE : STATUS_ENABLE })
    await loadData()
  }

  return (
    <ResourcePageShell
      title="技能配置"
      description="维护可返回给客户端阅读的提示词、SOP、工作流和知识内容。"
      actions={
        <Button
          onClick={() => {
            setForm(emptyForm)
            setDialogOpen(true)
          }}
        >
          <Plus data-icon="inline-start" />
          创建技能
        </Button>
      }
    >
      <SkillToolbar
        keyword={keyword}
        type={type}
        status={status}
        onKeywordChange={setKeyword}
        onTypeChange={setType}
        onStatusChange={setStatus}
        onSearch={loadData}
      />
      {error && <div className="border-t border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <SkillTable data={data} onEdit={openEditDialog} onToggleStatus={toggleStatus} />
      <SkillDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
    </ResourcePageShell>
  )
}
