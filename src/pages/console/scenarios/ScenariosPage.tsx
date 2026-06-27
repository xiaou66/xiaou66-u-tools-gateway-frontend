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
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import { TagInput } from '@/features/ai-config/components/TagInput'
import type { AiScenario, AiScenarioCreateRequest, CommonStatus } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { Textarea } from '@/shared/components/ui/textarea'
import type { PageResult } from '@/shared/api/types'

const PAGE_SIZE = 10
const ALL_STATUS = 'all'

type ScenarioForm = AiScenarioCreateRequest & {
  id?: number
}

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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<ScenarioForm>(emptyForm)
  const [bindTarget, setBindTarget] = useState<AiScenario | null>(null)
  const [bindCapabilityId, setBindCapabilityId] = useState('')
  const [bindPriority, setBindPriority] = useState('0')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageScenarios({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载场景失败')
    } finally {
      setLoading(false)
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
      <ScenarioTable data={data} loading={loading} onEdit={openEditDialog} onBind={setBindTarget} onToggleStatus={toggleStatus} />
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

function ScenarioToolbar({
  keyword,
  status,
  onKeywordChange,
  onStatusChange,
  onSearch,
}: {
  keyword: string
  status?: CommonStatus
  onKeywordChange: (value: string) => void
  onStatusChange: (value?: CommonStatus) => void
  onSearch: () => void
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识或名称搜索" />
      <Select value={status === undefined ? ALL_STATUS : String(status)} onValueChange={(value) => onStatusChange(parseStatus(value))}>
        <SelectTrigger className="w-full md:w-36">
          <SelectValue placeholder="状态" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL_STATUS}>全部状态</SelectItem>
            <SelectItem value={String(STATUS_ENABLE)}>启用</SelectItem>
            <SelectItem value={String(STATUS_DISABLE)}>禁用</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}

function ScenarioTable({
  data,
  loading,
  onEdit,
  onBind,
  onToggleStatus,
}: {
  data: PageResult<AiScenario>
  loading: boolean
  onEdit: (scenario: AiScenario) => void
  onBind: (scenario: AiScenario) => void
  onToggleStatus: (scenario: AiScenario) => void
}) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>场景标识</TableHead>
            <TableHead>场景名称</TableHead>
            <TableHead>默认工作流标识</TableHead>
            <TableHead>优先级</TableHead>
            <TableHead>状态</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={6}>
                <Skeleton className="h-28" />
              </TableCell>
            </TableRow>
          ) : data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-32 text-center text-sm text-muted-foreground">
                暂无场景，请先创建任务场景。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((scenario) => (
              <TableRow key={scenario.id}>
                <TableCell className="font-medium">{scenario.key}</TableCell>
                <TableCell>{scenario.name}</TableCell>
                <TableCell>{scenario.defaultWorkflowKey || '-'}</TableCell>
                <TableCell>{scenario.priority || 0}</TableCell>
                <TableCell>
                  <StatusBadge status={scenario.status} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(scenario)}>
                      编辑
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onBind(scenario)}>
                      绑定能力
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onToggleStatus(scenario)}>
                      {scenario.status === STATUS_ENABLE ? '禁用' : '启用'}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">共 {data.total} 条</p>
    </div>
  )
}

function ScenarioBindDialog({
  scenario,
  capabilityId,
  priority,
  onCapabilityIdChange,
  onPriorityChange,
  onOpenChange,
  onBind,
  onUnbind,
}: {
  scenario: AiScenario | null
  capabilityId: string
  priority: string
  onCapabilityIdChange: (value: string) => void
  onPriorityChange: (value: string) => void
  onOpenChange: (open: boolean) => void
  onBind: () => Promise<void>
  onUnbind: () => Promise<void>
}) {
  return (
    <Dialog open={Boolean(scenario)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>绑定能力</DialogTitle>
          <DialogDescription>绑定关系按优先级返回能力，禁用和高风险能力仍由后端过滤。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <FormInput label="场景 ID" value={scenario ? String(scenario.id) : ''} onChange={() => undefined} />
          <FormInput label="能力 ID" type="number" value={capabilityId} onChange={onCapabilityIdChange} />
          <FormInput label="优先级" type="number" value={priority} onChange={onPriorityChange} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => void onUnbind()}>
            解绑
          </Button>
          <Button onClick={() => void onBind()}>绑定</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ScenarioDialog({
  open,
  form,
  onOpenChange,
  onFormChange,
  onSubmit,
}: {
  open: boolean
  form: ScenarioForm
  onOpenChange: (open: boolean) => void
  onFormChange: (form: ScenarioForm) => void
  onSubmit: () => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑场景' : '创建场景'}</DialogTitle>
          <DialogDescription>场景负责组织任务上下文，不直接执行外部工具调用。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <FormInput label="场景标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <FormInput label="场景名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <FormInput
            label="默认工作流标识"
            value={form.defaultWorkflowKey || ''}
            onChange={(defaultWorkflowKey) => onFormChange({ ...form, defaultWorkflowKey })}
          />
          <FormInput
            label="优先级"
            type="number"
            value={String(form.priority || 0)}
            onChange={(priority) => onFormChange({ ...form, priority: Number(priority) })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>场景说明</Label>
            <Textarea value={form.description || ''} onChange={(event) => onFormChange({ ...form, description: event.target.value })} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>普通标签</Label>
            <TagInput value={form.tagNames} onChange={(tagNames) => onFormChange({ ...form, tagNames })} placeholder="回车或逗号添加" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>技术栈标签</Label>
            <TagInput
              value={form.techStackNames}
              onChange={(techStackNames) => onFormChange({ ...form, techStackNames })}
              placeholder="例如 Java, Spring Boot"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={() => void onSubmit()}>{form.id ? '保存' : '创建'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FormInput({
  label,
  type = 'text',
  value,
  onChange,
}: {
  label: string
  type?: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

function parseStatus(value: string): CommonStatus | undefined {
  if (value === String(STATUS_ENABLE)) {
    return STATUS_ENABLE
  }
  if (value === String(STATUS_DISABLE)) {
    return STATUS_DISABLE
  }
  return undefined
}
