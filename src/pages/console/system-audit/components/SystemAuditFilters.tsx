/**
 * 系统审计组合筛选。
 *
 * 表单字段逐一对应后端分页 VO；数值字段只有在合法正整数时提交，避免把
 * 空字符串或无效数字发送到 Spring 参数绑定边界。
 */
import { useState } from 'react'
import type { SystemAuditPageRequest } from '@/features/system-access/types'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

/** 不包含分页字段的筛选值。 */
export type SystemAuditFiltersValue = Omit<SystemAuditPageRequest, 'pageNo' | 'pageSize'>

/** 系统审计筛选属性。 */
export type SystemAuditFiltersProps = { /** 提交组合筛选。 */ onSubmit: (filters: SystemAuditFiltersValue) => void }

/** 渲染系统审计组合筛选。 */
export function SystemAuditFilters({ onSubmit }: SystemAuditFiltersProps) {
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [operatorUserId, setOperatorUserId] = useState('')
  const [eventType, setEventType] = useState('')
  const [targetType, setTargetType] = useState('')
  const [targetId, setTargetId] = useState('')
  const [resultStatus, setResultStatus] = useState('all')

  /** 仅向页面提交后端可接受的非空筛选。 */
  const submit = () => {
    const filters: SystemAuditFiltersValue = {}
    if (startTime) filters.startTime = startTime
    if (endTime) filters.endTime = endTime
    if (operatorUserId) filters.operatorUserId = Number(operatorUserId)
    if (eventType.trim()) filters.eventType = eventType.trim()
    if (targetType.trim()) filters.targetType = targetType.trim()
    if (targetId) filters.targetId = Number(targetId)
    if (resultStatus !== 'all') filters.resultStatus = resultStatus as 'SUCCESS' | 'FAILED'
    onSubmit(filters)
  }

  return (
    <FieldGroup className="rounded-lg border p-4 md:grid md:grid-cols-4">
      <Field><FieldLabel htmlFor="audit-start-time">开始时间</FieldLabel><Input id="audit-start-time" type="datetime-local" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-end-time">结束时间</FieldLabel><Input id="audit-end-time" type="datetime-local" value={endTime} onChange={(event) => setEndTime(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-operator-id">操作者 ID</FieldLabel><Input id="audit-operator-id" type="number" min="1" value={operatorUserId} onChange={(event) => setOperatorUserId(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-event-type">事件类型</FieldLabel><Input id="audit-event-type" value={eventType} placeholder="例如 USER_CREATED" onChange={(event) => setEventType(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-target-type">目标类型</FieldLabel><Input id="audit-target-type" value={targetType} placeholder="例如 USER" onChange={(event) => setTargetType(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-target-id">目标 ID</FieldLabel><Input id="audit-target-id" type="number" min="1" value={targetId} onChange={(event) => setTargetId(event.target.value)} /></Field>
      <Field><FieldLabel htmlFor="audit-result-status">结果状态</FieldLabel><Select value={resultStatus} onValueChange={setResultStatus}><SelectTrigger id="audit-result-status" aria-label="结果状态"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">全部结果</SelectItem><SelectItem value="SUCCESS">成功</SelectItem><SelectItem value="FAILED">失败</SelectItem></SelectGroup></SelectContent></Select></Field>
      <div className="flex items-end"><Button variant="outline" onClick={submit}>查询</Button></div>
    </FieldGroup>
  )
}
