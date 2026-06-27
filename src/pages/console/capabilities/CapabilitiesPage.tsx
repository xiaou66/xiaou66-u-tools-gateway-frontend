/**
 * Capability 配置页面。
 *
 * Capability 是 Gateway 的统一能力索引，负责连接 Skill、Workflow Skill 和
 * 后续 Tool，并提供风险等级给任务上下文过滤使用。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { createCapability, pageCapabilities, updateCapability, updateCapabilityStatus } from '@/features/ai-config/api/capabilities'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import { TagInput } from '@/features/ai-config/components/TagInput'
import type {
  AiCapability,
  AiCapabilityCreateRequest,
  CapabilityType,
  CommonStatus,
  RiskLevel,
} from '@/features/ai-config/types'
import { CAPABILITY_TYPES, RISK_LEVELS, STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { Textarea } from '@/shared/components/ui/textarea'
import type { PageResult } from '@/shared/api/types'

const PAGE_SIZE = 10
const ALL_VALUE = 'all'

type CapabilityForm = AiCapabilityCreateRequest & {
  id?: number
}

const emptyForm: CapabilityForm = {
  key: '',
  name: '',
  type: 'SKILL',
  refId: 0,
  description: '',
  riskLevel: 'low',
  tagNames: [],
  techStackNames: [],
}

/**
 * 渲染 Capability 配置页。
 */
export function CapabilitiesPage() {
  const [pageNo] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [type, setType] = useState<CapabilityType | undefined>()
  const [riskLevel, setRiskLevel] = useState<RiskLevel | undefined>()
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [data, setData] = useState<PageResult<AiCapability>>({ list: [], total: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<CapabilityForm>(emptyForm)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageCapabilities({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, type, riskLevel, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载 Capability 失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, pageNo, riskLevel, status, type])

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
      title="Capability 配置"
      description="维护统一能力索引、引用对象和风险等级。"
      actions={
        <Button
          onClick={() => {
            setForm(emptyForm)
            setDialogOpen(true)
          }}
        >
          <Plus data-icon="inline-start" />
          创建 Capability
        </Button>
      }
    >
      <CapabilityToolbar
        keyword={keyword}
        type={type}
        riskLevel={riskLevel}
        status={status}
        onKeywordChange={setKeyword}
        onTypeChange={setType}
        onRiskLevelChange={setRiskLevel}
        onStatusChange={setStatus}
        onSearch={loadData}
      />
      {error && <div className="border-t border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <CapabilityTable data={data} loading={loading} onEdit={openEditDialog} onToggleStatus={toggleStatus} />
      <CapabilityDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
    </ResourcePageShell>
  )
}

function CapabilityToolbar({
  keyword,
  type,
  riskLevel,
  status,
  onKeywordChange,
  onTypeChange,
  onRiskLevelChange,
  onStatusChange,
  onSearch,
}: {
  keyword: string
  type?: CapabilityType
  riskLevel?: RiskLevel
  status?: CommonStatus
  onKeywordChange: (value: string) => void
  onTypeChange: (value?: CapabilityType) => void
  onRiskLevelChange: (value?: RiskLevel) => void
  onStatusChange: (value?: CommonStatus) => void
  onSearch: () => void
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按 key 或名称搜索" />
      <OptionSelect value={type} allLabel="全部类型" options={CAPABILITY_TYPES} onChange={(value) => onTypeChange(value as CapabilityType | undefined)} />
      <OptionSelect value={riskLevel} allLabel="全部风险" options={RISK_LEVELS} onChange={(value) => onRiskLevelChange(value as RiskLevel | undefined)} />
      <StatusSelect value={status} onChange={onStatusChange} />
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}

function CapabilityTable({
  data,
  loading,
  onEdit,
  onToggleStatus,
}: {
  data: PageResult<AiCapability>
  loading: boolean
  onEdit: (capability: AiCapability) => void
  onToggleStatus: (capability: AiCapability) => void
}) {
  if (loading) {
    return <Skeleton className="m-4 h-56" />
  }
  if (data.list.length === 0) {
    return <div className="p-8 text-center text-sm text-muted-foreground">暂无 Capability，请先创建能力索引。</div>
  }
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>key</TableHead>
            <TableHead>name</TableHead>
            <TableHead>type</TableHead>
            <TableHead>refId</TableHead>
            <TableHead>riskLevel</TableHead>
            <TableHead>status</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.list.map((capability) => (
            <TableRow key={capability.id}>
              <TableCell className="font-medium">{capability.key}</TableCell>
              <TableCell>{capability.name}</TableCell>
              <TableCell>{capability.type}</TableCell>
              <TableCell>{capability.refId}</TableCell>
              <TableCell>{capability.riskLevel}</TableCell>
              <TableCell>
                <StatusBadge status={capability.status} />
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(capability)}>
                    编辑
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onToggleStatus(capability)}>
                    {capability.status === STATUS_ENABLE ? '禁用' : '启用'}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">共 {data.total} 条</p>
    </div>
  )
}

function CapabilityDialog({
  open,
  form,
  onOpenChange,
  onFormChange,
  onSubmit,
}: {
  open: boolean
  form: CapabilityForm
  onOpenChange: (open: boolean) => void
  onFormChange: (form: CapabilityForm) => void
  onSubmit: () => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑 Capability' : '创建 Capability'}</DialogTitle>
          <DialogDescription>Capability 只维护能力索引和风险信息，HTTP Tool 第一版不在前端执行。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <FormInput label="key" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <FormInput label="name" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <OptionField
            label="type"
            value={form.type}
            options={CAPABILITY_TYPES}
            onChange={(type) => onFormChange({ ...form, type: type as CapabilityType })}
          />
          <FormInput label="refId" type="number" value={String(form.refId)} onChange={(refId) => onFormChange({ ...form, refId: Number(refId) })} />
          <OptionField
            label="riskLevel"
            value={form.riskLevel}
            options={RISK_LEVELS}
            onChange={(riskLevel) => onFormChange({ ...form, riskLevel: riskLevel as RiskLevel })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>description</Label>
            <Textarea value={form.description || ''} onChange={(event) => onFormChange({ ...form, description: event.target.value })} />
          </div>
          <TagFields form={form} onFormChange={onFormChange} />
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

function TagFields({ form, onFormChange }: { form: CapabilityForm; onFormChange: (form: CapabilityForm) => void }) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label>普通标签</Label>
        <TagInput value={form.tagNames} onChange={(tagNames) => onFormChange({ ...form, tagNames })} placeholder="回车或逗号添加" />
      </div>
      <div className="flex flex-col gap-2">
        <Label>技术栈标签</Label>
        <TagInput value={form.techStackNames} onChange={(techStackNames) => onFormChange({ ...form, techStackNames })} placeholder="例如 Java" />
      </div>
    </>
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

function OptionField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <OptionSelect value={value} options={options} onChange={(nextValue) => nextValue && onChange(nextValue)} />
    </div>
  )
}

function OptionSelect<T extends string>({
  value,
  options,
  allLabel,
  onChange,
}: {
  value?: T
  options: readonly T[]
  allLabel?: string
  onChange: (value?: T) => void
}) {
  return (
    <Select value={value || ALL_VALUE} onValueChange={(nextValue) => onChange(nextValue === ALL_VALUE ? undefined : (nextValue as T))}>
      <SelectTrigger className="w-full md:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {allLabel && <SelectItem value={ALL_VALUE}>{allLabel}</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function StatusSelect({ value, onChange }: { value?: CommonStatus; onChange: (value?: CommonStatus) => void }) {
  return (
    <Select value={value === undefined ? ALL_VALUE : String(value)} onValueChange={(nextValue) => onChange(parseStatus(nextValue))}>
      <SelectTrigger className="w-full md:w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value={ALL_VALUE}>全部状态</SelectItem>
          <SelectItem value={String(STATUS_ENABLE)}>启用</SelectItem>
          <SelectItem value={String(STATUS_DISABLE)}>禁用</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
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
