/**
 * Project 配置页面。
 *
 * 该页面面向后台管理员维护项目元数据和默认场景。Project 不代表源码仓库，
 * 只作为 Gateway 判断任务上下文的项目入口。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { createProject, pageProjects, updateProject, updateProjectStatus } from '@/features/ai-config/api/projects'
import { bindProjectScenario, unbindProjectScenario } from '@/features/ai-config/api/relations'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type { AiProject, CommonStatus } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import type { PageResult } from '@/shared/api/types'
import { ProjectBindDialog } from './components/ProjectBindDialog'
import { ProjectDialog, type ProjectForm } from './components/ProjectDialog'
import { ProjectTable } from './components/ProjectTable'
import { ProjectToolbar } from './components/ProjectToolbar'

const PAGE_SIZE = 10

const emptyForm: ProjectForm = {
  key: '',
  name: '',
  displayName: '',
  description: '',
  defaultScenarioKey: '',
  tagNames: [],
  techStackNames: [],
}

/**
 * 渲染 Project 配置页。
 */
export function ProjectsPage() {
  const [pageNo] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [data, setData] = useState<PageResult<AiProject>>({ list: [], total: 0 })
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<ProjectForm>(emptyForm)
  const [bindTarget, setBindTarget] = useState<AiProject | null>(null)
  const [bindScenarioId, setBindScenarioId] = useState('')

  const loadData = useCallback(async () => {
    setError('')
    try {
      setData(await pageProjects({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载项目失败')
    }
  }, [keyword, pageNo, status])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openCreateDialog = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEditDialog = (project: AiProject) => {
    setForm({
      id: project.id,
      key: project.key,
      name: project.name,
      displayName: project.displayName || '',
      description: project.description || '',
      defaultScenarioKey: project.defaultScenarioKey || '',
      tagNames: project.tagNames || [],
      techStackNames: project.techStackNames || [],
    })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (form.id) {
      await updateProject({ ...form, id: form.id })
    } else {
      await createProject(form)
    }
    setDialogOpen(false)
    await loadData()
  }

  const toggleStatus = async (project: AiProject) => {
    await updateProjectStatus({
      id: project.id,
      status: project.status === STATUS_ENABLE ? STATUS_DISABLE : STATUS_ENABLE,
    })
    await loadData()
  }

  const submitBind = async () => {
    if (!bindTarget || !bindScenarioId) {
      return
    }
    await bindProjectScenario({ projectId: bindTarget.id, scenarioId: Number(bindScenarioId) })
    setBindTarget(null)
    setBindScenarioId('')
  }

  const submitUnbind = async () => {
    if (!bindTarget || !bindScenarioId) {
      return
    }
    await unbindProjectScenario({ projectId: bindTarget.id, scenarioId: Number(bindScenarioId) })
    setBindTarget(null)
    setBindScenarioId('')
  }

  return (
    <ResourcePageShell
      title="项目配置"
      description="维护项目元数据、默认场景、普通标签和技术栈标签。"
      actions={
        <Button onClick={openCreateDialog}>
          <Plus data-icon="inline-start" />
          创建项目
        </Button>
      }
    >
      <ProjectToolbar
        keyword={keyword}
        status={status}
        onKeywordChange={setKeyword}
        onStatusChange={setStatus}
        onSearch={loadData}
      />
      {error && <div className="border-t border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <ProjectTable data={data} onEdit={openEditDialog} onBind={setBindTarget} onToggleStatus={toggleStatus} />
      <ProjectDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
      <ProjectBindDialog
        project={bindTarget}
        scenarioId={bindScenarioId}
        onScenarioIdChange={setBindScenarioId}
        onOpenChange={(open) => {
          if (!open) {
            setBindTarget(null)
          }
        }}
        onBind={submitBind}
        onUnbind={submitUnbind}
      />
    </ResourcePageShell>
  )
}
