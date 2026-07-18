/**
 * Audit Log 组合筛选栏。
 *
 * 筛选值先在表单内编辑，点击查询后一次提交，避免每次键入都触发审计查询。
 */
import { useState } from 'react'
import type {
  AuditFilterField,
  AuditFilterOption,
  AuditLogPageRequest,
  AuditResultStatus,
  AuditToolSource,
} from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { DateTimeRangePicker } from '@/shared/components/ui/date-time-range-picker'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import type { DateTimeRangeValue } from '@/shared/lib/date-time-range'
import { AuditFilterCombobox } from './AuditFilterCombobox'

/** 不含分页字段的页面筛选条件。 */
export type AuditLogFiltersValue = Omit<AuditLogPageRequest, 'pageNo' | 'pageSize'>

/** Audit Log 筛选栏属性。 */
export type AuditLogFiltersProps = {
  /** 当前已应用筛选。 */
  value: AuditLogFiltersValue
  /** 提交新的组合筛选。 */
  onSubmit: (value: AuditLogFiltersValue) => void
}

/** 当前五个资源筛选字段的完整选项状态。 */
type SelectedFilterOptions = Record<AuditFilterField, AuditFilterOption | null>

/** 工具来源中文选项，提交值保持后端英文枚举。 */
const TOOL_SOURCE_OPTIONS = [
  { value: 'BUILTIN', label: '内置工具' },
  { value: 'EXTERNAL_MCP', label: '外部 MCP' },
] as const

/** 结果状态中文选项，保留 UNKNOWN 的独立调查语义。 */
const RESULT_STATUS_OPTIONS = [
  { value: 'SUCCESS', label: '成功' },
  { value: 'FAILED', label: '失败' },
  { value: 'UNKNOWN', label: '结果未知' },
] as const

/** 从已提交值创建可展示的初始候选，接口返回后会替换为完整标签。 */
function selectedOptionsFromValue(value: AuditLogFiltersValue): SelectedFilterOptions {
  const option = (rawValue?: string | number): AuditFilterOption | null =>
    rawValue === undefined ? null : { value: String(rawValue), label: String(rawValue) }
  return {
    project: option(value.projectKey),
    scenario: option(value.scenarioKey),
    token: option(value.tokenId),
    server: option(value.serverKey),
    tool: option(value.toolName),
  }
}

/** 渲染审计组合筛选表单。 */
export function AuditLogFilters({ value, onSubmit }: AuditLogFiltersProps) {
  const [draft, setDraft] = useState<AuditLogFiltersValue>(value)
  const [selectedOptions, setSelectedOptions] = useState<SelectedFilterOptions>(() => selectedOptionsFromValue(value))

  /** 更新单个筛选字段。 */
  const update = <K extends keyof AuditLogFiltersValue>(key: K, next: AuditLogFiltersValue[K]) => {
    setDraft((current) => {
      const updated = { ...current, [key]: next }
      if (key === 'toolSource') delete updated.toolName
      return updated
    })
    if (key === 'toolSource') setSelectedOptions((current) => ({ ...current, tool: null }))
  }

  /** 用已确认范围替换两端，缺失端点必须从草稿移除。 */
  const updateTimeRange = (range: DateTimeRangeValue) => {
    setDraft((current) => {
      const next = { ...current }
      delete next.startTime
      delete next.endTime
      return { ...next, ...range }
    })
  }

  /** 把完整候选转换为现有精确查询字段，并同步展示状态。 */
  const updateOption = (field: AuditFilterField, option: AuditFilterOption | null) => {
    setSelectedOptions((current) => {
      const next = { ...current, [field]: option }
      if (field === 'project') {
        next.scenario = null
        next.tool = null
      }
      if (field === 'scenario' || field === 'server') next.tool = null
      return next
    })
    setDraft((current) => {
      const next = { ...current }
      if (field === 'project') {
        if (option) next.projectKey = option.value
        else delete next.projectKey
      }
      if (field === 'scenario') {
        if (option) next.scenarioKey = option.value
        else delete next.scenarioKey
      }
      if (field === 'token') {
        if (option) next.tokenId = parseOptionalId(option.value)
        else delete next.tokenId
      }
      if (field === 'server') {
        if (option) next.serverKey = option.value
        else delete next.serverKey
      }
      if (field === 'tool') {
        if (option) next.toolName = option.value
        else delete next.toolName
      }
      if (field === 'project') {
        delete next.scenarioKey
        delete next.toolName
      }
      if (field === 'scenario' || field === 'server') {
        delete next.toolName
      }
      return next
    })
  }

  /** 清空空字符串后提交，确保 URL 查询参数保持简洁。 */
  const submit = () => onSubmit(compactFilters(draft))

  /** 清空所有组合筛选。 */
  const reset = () => {
    setDraft({})
    setSelectedOptions(selectedOptionsFromValue({}))
    onSubmit({})
  }

  return (
    <div className="grid gap-3 rounded-lg border bg-card p-4">
      <FieldGroup className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Field className="md:col-span-2">
          <FieldLabel htmlFor="audit-call-time-start">调用时间</FieldLabel>
          <DateTimeRangePicker
            id="audit-call-time"
            aria-label="调用时间"
            precision="minute"
            value={{ startTime: draft.startTime, endTime: draft.endTime }}
            onValueChange={updateTimeRange}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="audit-filter-project">项目</FieldLabel>
          <AuditFilterCombobox id="audit-filter-project" field="project" label="项目" emptyLabel="全部项目" value={selectedOptions.project} onValueChange={(option) => updateOption('project', option)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="audit-filter-scenario">场景</FieldLabel>
          <AuditFilterCombobox id="audit-filter-scenario" field="scenario" label="场景" emptyLabel="全部场景" dependencies={{ projectKey: draft.projectKey }} value={selectedOptions.scenario} onValueChange={(option) => updateOption('scenario', option)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="audit-filter-token">Token ID</FieldLabel>
          <AuditFilterCombobox id="audit-filter-token" field="token" label="Token ID" emptyLabel="全部 Token" value={selectedOptions.token} onValueChange={(option) => updateOption('token', option)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="audit-filter-server">MCP Server</FieldLabel>
          <AuditFilterCombobox id="audit-filter-server" field="server" label="MCP Server" emptyLabel="全部 MCP Server" value={selectedOptions.server} onValueChange={(option) => updateOption('server', option)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="audit-filter-tool">工具名称</FieldLabel>
          <AuditFilterCombobox id="audit-filter-tool" field="tool" label="工具名称" emptyLabel="全部工具" dependencies={{ projectKey: draft.projectKey, scenarioKey: draft.scenarioKey, toolSource: draft.toolSource, serverKey: draft.serverKey }} value={selectedOptions.tool} onValueChange={(option) => updateOption('tool', option)} />
        </Field>
        <FieldGroup className="grid grid-cols-2 gap-3">
          <FilterSelect label="工具来源" emptyLabel="全部来源" value={draft.toolSource} options={TOOL_SOURCE_OPTIONS} onChange={(next) => update('toolSource', next as AuditToolSource | undefined)} />
          <FilterSelect label="结果状态" emptyLabel="全部状态" value={draft.resultStatus} options={RESULT_STATUS_OPTIONS} onChange={(next) => update('resultStatus', next as AuditResultStatus | undefined)} />
        </FieldGroup>
      </FieldGroup>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={reset}>重置</Button>
        <Button onClick={submit}>查询</Button>
      </div>
    </div>
  )
}

/** 下拉筛选属性。 */
type FilterSelectProps = {
  /** 用户可见标签。 */
  label: string
  /** 未选择时的中文文案。 */
  emptyLabel: string
  /** 当前可选筛选值。 */
  value?: string
  /** 稳定枚举选项。 */
  options: readonly { value: string; label: string }[]
  /** 提交新的可选值。 */
  onChange: (value?: string) => void
}

/** 渲染可清空的枚举筛选。 */
function FilterSelect({ label, emptyLabel, value, options, onChange }: FilterSelectProps) {
  const id = `audit-filter-${label}`
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value || 'ALL'} onValueChange={(next) => onChange(next === 'ALL' ? undefined : next)}>
        <SelectTrigger id={id} className="w-full" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="ALL">{emptyLabel}</SelectItem>
            {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

/** 将正整数文本转换为后端 ID。 */
function parseOptionalId(value: string) {
  return value ? Number(value) : undefined
}

/** 删除空字符串，避免空值被当成实际服务端筛选条件。 */
function compactFilters(value: AuditLogFiltersValue) {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== '' && field !== undefined)) as AuditLogFiltersValue
}
