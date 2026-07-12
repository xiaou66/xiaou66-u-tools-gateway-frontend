/**
 * Audit Log 组合筛选栏。
 *
 * 筛选值先在表单内编辑，点击查询后一次提交，避免每次键入都触发审计查询。
 */
import { useState } from 'react'
import type { AuditLogPageRequest, AuditResultStatus, AuditToolSource } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

/** 不含分页字段的页面筛选条件。 */
export type AuditLogFiltersValue = Omit<AuditLogPageRequest, 'pageNo' | 'pageSize'>

/** Audit Log 筛选栏属性。 */
export type AuditLogFiltersProps = {
  /** 当前已应用筛选。 */
  value: AuditLogFiltersValue
  /** 提交新的组合筛选。 */
  onSubmit: (value: AuditLogFiltersValue) => void
}

/** 渲染审计组合筛选表单。 */
export function AuditLogFilters({ value, onSubmit }: AuditLogFiltersProps) {
  const [draft, setDraft] = useState<AuditLogFiltersValue>(value)

  /** 更新单个筛选字段。 */
  const update = <K extends keyof AuditLogFiltersValue>(key: K, next: AuditLogFiltersValue[K]) => {
    setDraft((current) => ({ ...current, [key]: next }))
  }

  /** 清空空字符串后提交，确保 URL 查询参数保持简洁。 */
  const submit = () => onSubmit(compactFilters(draft))

  /** 清空所有组合筛选。 */
  const reset = () => {
    setDraft({})
    onSubmit({})
  }

  return (
    <div className="grid gap-3 rounded-lg border bg-card p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <FilterInput label="开始时间" type="datetime-local" value={draft.startTime} onChange={(next) => update('startTime', next)} />
        <FilterInput label="结束时间" type="datetime-local" value={draft.endTime} onChange={(next) => update('endTime', next)} />
        <FilterInput label="Project" value={draft.projectKey} onChange={(next) => update('projectKey', next)} />
        <FilterInput label="Scenario" value={draft.scenarioKey} onChange={(next) => update('scenarioKey', next)} />
        <FilterInput label="Token ID" type="number" value={draft.tokenId?.toString()} onChange={(next) => update('tokenId', parseOptionalId(next))} />
        <FilterInput label="MCP Server" value={draft.serverKey} onChange={(next) => update('serverKey', next)} />
        <FilterInput label="工具名称" value={draft.toolName} onChange={(next) => update('toolName', next)} />
        <div className="grid grid-cols-2 gap-3">
          <FilterSelect label="工具来源" value={draft.toolSource} options={['BUILTIN', 'EXTERNAL_MCP']} onChange={(next) => update('toolSource', next as AuditToolSource | undefined)} />
          <FilterSelect label="结果状态" value={draft.resultStatus} options={['SUCCESS', 'FAILED', 'UNKNOWN']} onChange={(next) => update('resultStatus', next as AuditResultStatus | undefined)} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={reset}>重置</Button>
        <Button onClick={submit}>查询</Button>
      </div>
    </div>
  )
}

/** 文本类筛选输入属性。 */
type FilterInputProps = {
  label: string
  value?: string
  type?: 'text' | 'number' | 'datetime-local'
  onChange: (value: string) => void
}

/** 渲染具备稳定可访问名称的筛选输入。 */
function FilterInput({ label, value, type = 'text', onChange }: FilterInputProps) {
  const id = `audit-filter-${label}`
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value || ''} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

/** 下拉筛选属性。 */
type FilterSelectProps = {
  label: string
  value?: string
  options: string[]
  onChange: (value?: string) => void
}

/** 渲染可清空的枚举筛选。 */
function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <Select value={value || 'ALL'} onValueChange={(next) => onChange(next === 'ALL' ? undefined : next)}>
        <SelectTrigger className="w-full" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部</SelectItem>
          {options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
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
