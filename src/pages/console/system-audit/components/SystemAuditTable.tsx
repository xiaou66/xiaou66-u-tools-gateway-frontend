/**
 * 系统审计列表表格。
 *
 * 表格展示调查所需的操作者、目标、来源、结果和时间摘要，完整安全变更摘要
 * 只在详情 Drawer 中按需加载，减少列表噪声与敏感面。
 */
import type { SystemAuditLog } from '@/features/system-access/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/** 第一版稳定审计事件对应的中文调查名称。 */
const EVENT_LABELS: Record<string, string> = {
  LOGIN_SUCCEEDED: '登录成功', LOGIN_FAILED: '登录失败', LOGOUT: '主动退出', FORCED_LOGOUT: '强制下线',
  USER_CREATED: '创建用户', USER_UPDATED: '更新用户资料', USER_STATUS_CHANGED: '用户状态变化', USER_PASSWORD_RESET: '重置用户密码', USER_ROLES_CHANGED: '用户角色变化',
  ROLE_CREATED: '创建角色', ROLE_UPDATED: '更新角色', ROLE_STATUS_CHANGED: '角色状态变化', ROLE_DELETED: '删除角色', ROLE_PERMISSIONS_CHANGED: '角色权限变化',
  SUPER_ADMIN_CHANGED: '超级管理员变化', AUDIT_CLEARED: '清空系统审计',
}

/** 系统审计表格属性。 */
export type SystemAuditTableProps = { /** 当前分页审计。 */ logs: SystemAuditLog[]; /** 查看详情。 */ onView: (id: number) => void }

/** 渲染系统审计分页表格。 */
export function SystemAuditTable({ logs, onView }: SystemAuditTableProps) {
  if (logs.length === 0) return <Empty className="min-h-72"><EmptyHeader><EmptyTitle>暂无系统审计</EmptyTitle><EmptyDescription>当前筛选条件下没有操作记录。</EmptyDescription></EmptyHeader></Empty>
  return (
    <Table><TableHeader><TableRow><TableHead>事件</TableHead><TableHead>操作者</TableHead><TableHead>目标</TableHead><TableHead>来源 IP</TableHead><TableHead>结果</TableHead><TableHead>发生时间</TableHead><TableHead className="text-right">操作</TableHead></TableRow></TableHeader>
      <TableBody>{logs.map((log) => <TableRow key={log.id}><TableCell><div className="flex flex-col gap-1"><span className="font-medium">{eventLabel(log.eventType)}</span><code className="text-xs text-muted-foreground">{log.eventType}</code></div></TableCell><TableCell>{log.operatorDisplaySnapshot || '匿名'}{log.operatorUserId ? <span className="ml-1 text-xs text-muted-foreground">#{log.operatorUserId}</span> : null}</TableCell><TableCell>{log.targetDisplaySnapshot || '-'}{log.targetId ? <span className="ml-1 text-xs text-muted-foreground">#{log.targetId}</span> : null}</TableCell><TableCell>{log.sourceIp || '-'}</TableCell><TableCell><Badge variant={log.resultStatus === 'SUCCESS' ? 'default' : 'destructive'}>{log.resultStatus === 'SUCCESS' ? '成功' : '失败'}</Badge></TableCell><TableCell>{log.occurredAt}</TableCell><TableCell className="text-right"><Button variant="outline" size="sm" aria-label={`查看系统审计 ${log.id}`} onClick={() => onView(log.id)}>查看</Button></TableCell></TableRow>)}</TableBody>
    </Table>
  )
}

/** 将稳定事件类型转换为固定中文名称。 */
function eventLabel(eventType: string): string {
  const label = EVENT_LABELS[eventType]
  if (!label) throw new Error(`系统审计包含未登记事件类型：${eventType}`)
  return label
}
