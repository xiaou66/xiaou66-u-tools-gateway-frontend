/**
 * 系统审计组合筛选。
 *
 * 表单字段逐一对应后端分页 VO；数值字段只有在合法正整数时提交，避免把
 * 空字符串或无效数字发送到 Spring 参数绑定边界。
 */
import { useState } from 'react'
import type { SystemAuditEventOption, SystemAuditPageRequest, SystemUserOption } from '@/features/system-access/types'
import { Button } from '@/shared/components/ui/button'
import { DateTimeRangePicker } from '@/shared/components/ui/date-time-range-picker'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import type { DateTimeRangeValue } from '@/shared/lib/date-time-range'
import { SystemAuditOperatorSelect } from './SystemAuditOperatorSelect'

/** 不包含分页字段的筛选值。 */
export type SystemAuditFiltersValue = Omit<SystemAuditPageRequest, 'pageNo' | 'pageSize'>

/** 系统审计筛选属性。 */
export type SystemAuditFiltersProps = {
  /** 后端稳定事件选项。 */
  eventOptions: SystemAuditEventOption[]
  /** 是否展示受最小权限保护的操作者筛选。 */
  showOperator: boolean
  /** 提交组合筛选。 */
  onSubmit: (filters: SystemAuditFiltersValue) => void
  /** 重置后立即查询全部记录。 */
  onReset: () => void
  /** 用户选项 API 违反 Error 契约时交给页面边界。 */
  onContractError: (error: TypeError) => void
}

/** 渲染系统审计组合筛选。 */
export function SystemAuditFilters(props: SystemAuditFiltersProps) {
  const { eventOptions, showOperator, onSubmit, onReset, onContractError } = props
  const [timeRange, setTimeRange] = useState<DateTimeRangeValue>({})
  const [operator, setOperator] = useState<SystemUserOption | null>(null)
  const [resetVersion, setResetVersion] = useState(0)
  const [eventType, setEventType] = useState('all')
  const [resultStatus, setResultStatus] = useState('all')

  /** 仅向页面提交后端可接受的非空筛选。 */
  const submit = () => {
    const filters: SystemAuditFiltersValue = { ...timeRange }
    if (showOperator && operator) filters.operatorUserId = operator.id
    if (eventType !== 'all') filters.eventType = eventType
    if (resultStatus !== 'all') filters.resultStatus = resultStatus as 'SUCCESS' | 'FAILED'
    onSubmit(filters)
  }

  /** 同步清空可见字段，并通知页面立即读取第一页。 */
  const reset = () => {
    setTimeRange({})
    setOperator(null)
    setResetVersion((version) => version + 1)
    setEventType('all')
    setResultStatus('all')
    onReset()
  }

  return (
    <FieldGroup className="rounded-lg border p-4 md:grid md:grid-cols-4">
      <Field className="md:col-span-2">
        <FieldLabel htmlFor="system-audit-time-start">发生时间</FieldLabel>
        <DateTimeRangePicker
          id="system-audit-time"
          aria-label="发生时间"
          precision="minute"
          value={timeRange}
          onValueChange={setTimeRange}
        />
      </Field>
      {showOperator && (
        <Field>
          <FieldLabel htmlFor="audit-operator">操作者</FieldLabel>
          <SystemAuditOperatorSelect
            value={operator}
            resetVersion={resetVersion}
            onValueChange={setOperator}
            onContractError={onContractError}
          />
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor="audit-event-type">事件类型</FieldLabel>
        <Select value={eventType} onValueChange={setEventType}>
          <SelectTrigger id="audit-event-type" aria-label="事件类型"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">全部事件</SelectItem>
              {eventOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field><FieldLabel htmlFor="audit-result-status">结果状态</FieldLabel><Select value={resultStatus} onValueChange={setResultStatus}><SelectTrigger id="audit-result-status" aria-label="结果状态"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">全部结果</SelectItem><SelectItem value="SUCCESS">成功</SelectItem><SelectItem value="FAILED">失败</SelectItem></SelectGroup></SelectContent></Select></Field>
      <div className="flex items-end gap-2">
        <Button variant="outline" onClick={submit}>查询</Button>
        <Button variant="ghost" onClick={reset}>重置</Button>
      </div>
    </FieldGroup>
  )
}
