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
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import { TagInput } from '@/features/ai-config/components/TagInput'
import type { AiSkill, AiSkillCreateRequest, CommonStatus, ContentFormat, SkillType } from '@/features/ai-config/types'
import { CONTENT_FORMATS, SKILL_TYPES, STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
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

const SKILL_TYPE_LABELS: Record<SkillType, string> = {
  PROMPT: '提示词',
  SOP: '操作规范',
  WORKFLOW: '工作流',
  KNOWLEDGE: '知识库',
  CLIENT_INSTRUCTION: '客户端指令',
}

const CONTENT_FORMAT_LABELS: Record<ContentFormat, string> = {
  MARKDOWN: 'Markdown',
  YAML: 'YAML',
  JSON: 'JSON',
  TEXT: '纯文本',
}

type SkillForm = AiSkillCreateRequest & {
  id?: number
}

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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<SkillForm>(emptyForm)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageSkills({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, type, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载技能失败')
    } finally {
      setLoading(false)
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
      <SkillTable data={data} loading={loading} onEdit={openEditDialog} onToggleStatus={toggleStatus} />
      <SkillDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
    </ResourcePageShell>
  )
}

function SkillToolbar({
  keyword,
  type,
  status,
  onKeywordChange,
  onTypeChange,
  onStatusChange,
  onSearch,
}: {
  keyword: string
  type?: SkillType
  status?: CommonStatus
  onKeywordChange: (value: string) => void
  onTypeChange: (value?: SkillType) => void
  onStatusChange: (value?: CommonStatus) => void
  onSearch: () => void
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识或名称搜索" />
      <OptionSelect value={type} allLabel="全部类型" options={SKILL_TYPES} onChange={(value) => onTypeChange(value as SkillType | undefined)} />
      <StatusSelect value={status} onChange={onStatusChange} />
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}

function SkillTable({
  data,
  loading,
  onEdit,
  onToggleStatus,
}: {
  data: PageResult<AiSkill>
  loading: boolean
  onEdit: (skill: AiSkill) => void
  onToggleStatus: (skill: AiSkill) => void
}) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>技能标识</TableHead>
            <TableHead>技能名称</TableHead>
            <TableHead>类型</TableHead>
            <TableHead>版本</TableHead>
            <TableHead>内容格式</TableHead>
            <TableHead>状态</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={7}>
                <Skeleton className="h-28" />
              </TableCell>
            </TableRow>
          ) : data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                暂无技能，请先创建内容配置。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((skill) => (
              <TableRow key={skill.id}>
                <TableCell className="font-medium">{skill.key}</TableCell>
                <TableCell>{skill.name}</TableCell>
                <TableCell>{SKILL_TYPE_LABELS[skill.type]}</TableCell>
                <TableCell>{skill.version}</TableCell>
                <TableCell>{CONTENT_FORMAT_LABELS[skill.contentFormat]}</TableCell>
                <TableCell>
                  <StatusBadge status={skill.status} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(skill)}>
                      编辑
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onToggleStatus(skill)}>
                      {skill.status === STATUS_ENABLE ? '禁用' : '启用'}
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

function SkillDialog({
  open,
  form,
  onOpenChange,
  onFormChange,
  onSubmit,
}: {
  open: boolean
  form: SkillForm
  onOpenChange: (open: boolean) => void
  onFormChange: (form: SkillForm) => void
  onSubmit: () => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑技能' : '创建技能'}</DialogTitle>
          <DialogDescription>技能内容会返回给客户端阅读，避免在这里配置可执行外部调用。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <FormInput label="技能标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <FormInput label="技能名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <OptionField label="类型" value={form.type} options={SKILL_TYPES} onChange={(type) => onFormChange({ ...form, type: type as SkillType })} />
          <FormInput label="版本" value={form.version} onChange={(version) => onFormChange({ ...form, version })} />
          <OptionField
            label="内容格式"
            value={form.contentFormat}
            options={CONTENT_FORMATS}
            onChange={(contentFormat) => onFormChange({ ...form, contentFormat: contentFormat as ContentFormat })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>技能内容</Label>
            <Textarea className="min-h-56 font-mono" value={form.content} onChange={(event) => onFormChange({ ...form, content: event.target.value })} />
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

function TagFields({ form, onFormChange }: { form: SkillForm; onFormChange: (form: SkillForm) => void }) {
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

function FormInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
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
      <OptionSelect value={value} options={options} getLabel={getSkillOptionLabel} onChange={(nextValue) => nextValue && onChange(nextValue)} />
    </div>
  )
}

function OptionSelect<T extends string>({
  value,
  options,
  allLabel,
  getLabel,
  onChange,
}: {
  value?: T
  options: readonly T[]
  allLabel?: string
  getLabel?: (value: T) => string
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
              {getLabel ? getLabel(option) : option}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function getSkillOptionLabel(value: string): string {
  return SKILL_TYPE_LABELS[value as SkillType] || CONTENT_FORMAT_LABELS[value as ContentFormat] || value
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
