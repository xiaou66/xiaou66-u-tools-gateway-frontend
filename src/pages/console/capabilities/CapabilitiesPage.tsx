/**
 * Capability 配置页面。
 *
 * Capability 是 Gateway 的统一能力包，负责组织 Skill 和后续工具资源，并提供
 * 风险等级给任务上下文过滤使用。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { PERMISSIONS } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import { createCapability, pageCapabilities, updateCapability, updateCapabilityStatus } from '@/features/ai-config/api/capabilities'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type { AiCapability, CommonStatus, RiskLevel } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import type { PageResult } from '@/shared/api/types'
import { CapabilityDialog, type CapabilityForm } from './components/CapabilityDialog'
import { CapabilityResourceDrawer } from './components/CapabilityResourceDrawer'
import { CapabilityTable } from './components/CapabilityTable'
import { CapabilityToolbar } from './components/CapabilityToolbar'

const PAGE_SIZE = 10

const emptyForm: CapabilityForm = {
  key: '',
  name: '',
  description: '',
  riskLevel: 'low',
  tagNames: [],
  techStackNames: [],
}

/**
 * 渲染 Capability 配置页。
 */
export function CapabilitiesPage() {
  const { hasPermission } = useAuth()
  const [pageNo] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [riskLevel, setRiskLevel] = useState<RiskLevel | undefined>()
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [data, setData] = useState<PageResult<AiCapability>>({ list: [], total: 0 })
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<CapabilityForm>(emptyForm)
  const [resourceCapability, setResourceCapability] = useState<AiCapability | null>(null)
  const actions = {
    update: hasPermission(PERMISSIONS.AI_CAPABILITY_UPDATE),
    updateStatus: hasPermission(PERMISSIONS.AI_CAPABILITY_UPDATE_STATUS),
    assignResource: hasPermission(PERMISSIONS.AI_CAPABILITY_ASSIGN_RESOURCE),
  }

  const loadData = useCallback(async () => {
    setError('')
    try {
      setData(await pageCapabilities({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, riskLevel, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载能力失败')
    }
  }, [keyword, pageNo, riskLevel, status])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openEditDialog = (capability: AiCapability) => {
    setForm({ ...capability, tagNames: capability.tagNames || [], techStackNames: capability.techStackNames || [] })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (form.id) {
      await updateCapability({ ...form, id: form.id })
    } else {
      await createCapability(form)
    }
    setDialogOpen(false)
    await loadData()
  }

  const toggleStatus = async (capability: AiCapability) => {
    await updateCapabilityStatus({
      id: capability.id,
      status: capability.status === STATUS_ENABLE ? STATUS_DISABLE : STATUS_ENABLE,
    })
    await loadData()
  }

  return (
    <ResourcePageShell
      title="能力配置"
      description="维护统一能力包、资源组合和风险等级。"
      actions={hasPermission(PERMISSIONS.AI_CAPABILITY_CREATE) ? (
        <Button
          onClick={() => {
            setForm(emptyForm)
            setDialogOpen(true)
          }}
        >
          <Plus data-icon="inline-start" />
          创建能力
        </Button>
      ) : undefined}
    >
      <CapabilityToolbar
        keyword={keyword}
        riskLevel={riskLevel}
        status={status}
        onKeywordChange={setKeyword}
        onRiskLevelChange={setRiskLevel}
        onStatusChange={setStatus}
        onSearch={loadData}
      />
      {error && <div className="border-t border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <CapabilityTable data={data} actions={actions} onEdit={openEditDialog} onBindResources={setResourceCapability} onToggleStatus={toggleStatus} />
      <CapabilityDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
      <CapabilityResourceDrawer capability={resourceCapability} onOpenChange={(open) => !open && setResourceCapability(null)} />
    </ResourcePageShell>
  )
}
