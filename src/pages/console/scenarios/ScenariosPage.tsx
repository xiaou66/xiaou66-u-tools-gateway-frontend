/**
 * Scenario 配置页面。
 *
 * Scenario 用于组织一类研发任务的推荐能力和默认工作流。第一版页面只维护
 * 场景本体，和 Capability 的绑定入口会在关系绑定任务中补充。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { bindScenarioCapability, unbindScenarioCapability } from '@/features/ai-config/api/relations'
import { createScenario, pageScenarios, updateScenario, updateScenarioStatus } from '@/features/ai-config/api/scenarios'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type { AiScenario, CommonStatus } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import type { PageResult } from '@/shared/api/types'
import { ScenarioBindDialog } from './components/ScenarioBindDialog'
import { ScenarioDialog, type ScenarioForm } from './components/ScenarioDialog'
import { ScenarioTable } from './components/ScenarioTable'
import { ScenarioToolbar } from './components/ScenarioToolbar'

const PAGE_SIZE = 10

const emptyForm: ScenarioForm = {
  key: '',
  name: '',
  description: '',
  defaultWorkflowKey: '',
  priority: 0,
  tagNames: [],
  techStackNames: [],
}

/**
 * 渲染 Scenario 配置页。
 */
export function ScenariosPage() {
  const [pageNo] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [data, setData] = useState<PageResult<AiScenario>>({ list: [], total: 0 })
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<ScenarioForm>(emptyForm)
  const [bindTarget, setBindTarget] = useState<AiScenario | null>(null)
  const [bindCapabilityId, setBindCapabilityId] = useState('')
  const [bindPriority, setBindPriority] = useState('0')

  const loadData = useCallback(async () => {
    setError('')
    try {
      setData(await pageScenarios({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载场景失败')
    }
  }, [keyword, pageNo, status])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openCreateDialog = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEditDialog = (scenario: AiScenario) => {
    setForm({
      id: scenario.id,
      key: scenario.key,
      name: scenario.name,
      description: scenario.description || '',
      defaultWorkflowKey: scenario.defaultWorkflowKey || '',
      priority: scenario.priority || 0,
      tagNames: scenario.tagNames || [],
      techStackNames: scenario.techStackNames || [],
    })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (form.id) {
      await updateScenario({ ...form, id: form.id })
    } else {
      await createScenario(form)
    }
    setDialogOpen(false)
    await loadData()
  }

  const toggleStatus = async (scenario: AiScenario) => {
    await updateScenarioStatus({
      id: scenario.id,
      status: scenario.status === STATUS_ENABLE ? STATUS_DISABLE : STATUS_ENABLE,
    })
    await loadData()
  }

  const submitBind = async () => {
    if (!bindTarget || !bindCapabilityId) {
      return
    }
    await bindScenarioCapability({
      scenarioId: bindTarget.id,
      capabilityId: Number(bindCapabilityId),
      priority: Number(bindPriority || 0),
    })
    setBindTarget(null)
    setBindCapabilityId('')
  }

  const submitUnbind = async () => {
    if (!bindTarget || !bindCapabilityId) {
      return
    }
    await unbindScenarioCapability({ scenarioId: bindTarget.id, capabilityId: Number(bindCapabilityId) })
    setBindTarget(null)
    setBindCapabilityId('')
  }

  return (
    <ResourcePageShell
      title="场景配置"
      description="维护研发任务场景、默认工作流、优先级和适用技术栈。"
      actions={
        <Button onClick={openCreateDialog}>
          <Plus data-icon="inline-start" />
          创建场景
        </Button>
      }
    >
      <ScenarioToolbar
        keyword={keyword}
        status={status}
        onKeywordChange={setKeyword}
        onStatusChange={setStatus}
        onSearch={loadData}
      />
      {error && <div className="border-t border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <ScenarioTable data={data} onEdit={openEditDialog} onBind={setBindTarget} onToggleStatus={toggleStatus} />
      <ScenarioDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
      <ScenarioBindDialog
        scenario={bindTarget}
        capabilityId={bindCapabilityId}
        priority={bindPriority}
        onCapabilityIdChange={setBindCapabilityId}
        onPriorityChange={setBindPriority}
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
