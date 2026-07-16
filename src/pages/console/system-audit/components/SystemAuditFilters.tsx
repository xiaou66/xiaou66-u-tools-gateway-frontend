/**
 * 系统审计组合筛选。
 *
 * 表单字段逐一对应后端分页 VO；数值字段只有在合法正整数时提交，避免把
 * 空字符串或无效数字发送到 Spring 参数绑定边界。
 */
import { useState } from 'react'
import type { SystemAuditEventOption, SystemAuditPageRequest } from '@/features/system-access/types'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

/** 不包含分页字段的筛选值。 */
export type SystemAuditFiltersValue = Omit<SystemAuditPageRequest, 'pageNo' | 'pageSize'>

/** 系统审计筛选属性。 */
export type SystemAuditFiltersProps = {
  /** 后端稳定事件选项。 */
  eventOptions: SystemAuditEventOption[]
  /** 提交组合筛选。 */
  onSubmit: (filters: SystemAuditFiltersValue) => void
  /** 重置后立即查询全部记录。 */
  onReset: () => void
}

/** 渲染系统审计组合筛选。 */
export function SystemAuditFilters({ eventOptions, onSubmit, onReset }: SystemAuditFiltersProps) {
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [operatorUserId, setOperatorUserId] = useState('')
  const [eventType, setEventType] = useState('all')
  const [resultStatus, setResultStatus] = useState('all')

  /** 仅向页面提交后端可接受的非空筛选。 */
  const submit = () => {
    const filters: SystemAuditFiltersValue = {}
    if (startTime) filters.startTime = startTime
    if (endTime) filters.endTime = endTime
    if (operatorUserId) filters.operatorUserId = Number(operatorUserId)
    if (eventType !== 'all') filters.eventType = eventType
    if (resultStatus !== 'all') filters.resultStatus = resultStatus as 'SUCCESS' | 'FAILED'
    onSubmit(filters)
  }

  /** 同步清空可见字段，并通知页面立即读取第一页。 */
  const reset = () => {
    setStartTime('')
    setEndTime('')
    setOperatorUserId('')
    setEventType('all')
    setResultStatus('all')
    onReset()
  }

  return (
    <FieldGroup className="rounded-lg border p-4 md:grid md:grid-cols-4">
      <Field><FieldLabel htmlFor="audit-start-time">开始时间</FieldLabel><Input id="audit-start-time" type="datetime-local" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-end-time">结束时间</FieldLabel><Input id="audit-end-time" type="datetime-local" value={endTime} onChange={(event) => setEndTime(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-operator-id">操作者 ID</FieldLabel><Input id="audit-operator-id" type="number" min="1" value={operatorUserId} onChange={(event) => setOperatorUserId(event.target.value)} /></Field>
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
