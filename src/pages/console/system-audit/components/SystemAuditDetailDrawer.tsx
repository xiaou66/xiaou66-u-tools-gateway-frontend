/**
 * 系统审计详情 Drawer。
 *
 * 变更摘要先通过结构化 JSON 解析并递归移除凭据字段，任何格式异常都不会
 * 回显原始字符串，防止审计展示面扩大敏感信息暴露。
 */
import type { SystemAuditLog } from '@/features/system-access/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Badge } from '@/shared/components/ui/badge'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Skeleton } from '@/shared/components/ui/skeleton'

/** 摘要展示边界禁止出现的凭据字段，比较时忽略大小写。 */
const SENSITIVE_KEYS = new Set(['password', 'currentpassword', 'newpassword', 'temporarypassword', 'token', 'tokenhash', 'secret', 'credential', 'credentials'])

/** 后端目标类型的中文调查文案，稳定值仍保留用于排查。 */
const TARGET_TYPE_LABELS: Record<string, string> = {
  USER: '用户',
  ROLE: '角色',
  SYSTEM_AUDIT: '系统审计',
  PROJECT: '项目',
  SCENARIO: '场景',
  CAPABILITY: '能力',
  SKILL: '技能',
  MCP_SERVER: 'MCP Server',
  MCP_TOKEN: 'MCP Token',
  SESSION: '控制台会话',
}

/** 审计详情抽屉属性。 */
export type SystemAuditDetailDrawerProps = { /** 是否打开。 */ open: boolean; /** 当前详情。 */ log: SystemAuditLog | null; /** 详情错误。 */ error: string; /** 关闭抽屉。 */ onOpenChange: (open: boolean) => void }

/** 渲染系统审计详情和安全摘要。 */
export function SystemAuditDetailDrawer({ open, log, error, onOpenChange }: SystemAuditDetailDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}><DrawerContent><DrawerHeader><DrawerTitle>系统审计详情{log ? ` #${log.id}` : ''}</DrawerTitle><DrawerDescription>身份与授权变更的只读调查证据。</DrawerDescription></DrawerHeader>
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">{error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{!error && !log && <Skeleton className="h-72 rounded-lg" />}{log && <AuditDetail log={log} />}</div>
    </DrawerContent></Drawer>
  )
}

/** 单条审计详情属性。 */
type AuditDetailProps = { /** 当前审计记录。 */ log: SystemAuditLog }

/** 展示单条审计的调查字段。 */
function AuditDetail({ log }: AuditDetailProps) {
  return (
    <><dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 text-sm"><dt className="text-muted-foreground">事件类型</dt><dd>{log.eventName}（{log.eventType}）</dd><dt className="text-muted-foreground">操作者</dt><dd>{log.operatorDisplaySnapshot || '匿名'}{log.operatorUserId ? ` #${log.operatorUserId}` : ''}</dd><dt className="text-muted-foreground">目标</dt><dd>{log.targetDisplaySnapshot || '-'}{log.targetId ? ` #${log.targetId}` : ''}</dd><dt className="text-muted-foreground">目标类型</dt><dd>{formatTargetType(log.targetType)}</dd><dt className="text-muted-foreground">来源 IP</dt><dd>{log.sourceIp || '-'}</dd><dt className="text-muted-foreground">结果</dt><dd><Badge variant={log.resultStatus === 'SUCCESS' ? 'default' : 'destructive'}>{log.resultStatus === 'SUCCESS' ? '成功' : '失败'}</Badge></dd><dt className="text-muted-foreground">发生时间</dt><dd>{log.occurredAt}</dd></dl><section><h3 className="text-sm font-medium">安全变更摘要</h3><pre className="mt-2 overflow-x-auto rounded-lg border bg-muted/40 p-3 text-xs whitespace-pre-wrap">{formatSafeSummary(log.changeSummary)}</pre></section>{log.errorSummary && <section><h3 className="text-sm font-medium">失败分类</h3><p className="mt-2 text-sm text-muted-foreground">{log.errorSummary}</p></section>}</>
  )
}

/** 将已登记目标类型渲染为中文主文案和英文辅助值。 */
function formatTargetType(targetType: string | null) {
  if (!targetType) return '-'
  const label = TARGET_TYPE_LABELS[targetType]
  if (!label) throw new Error(`未登记的审计目标类型: ${targetType}`)
  return <>{label} <code className="text-xs text-muted-foreground">{targetType}</code></>
}

/** 解析并格式化不包含凭据字段的变更摘要。 */
function formatSafeSummary(summary: string | null): string {
  if (!summary) return '无变更摘要'
  try { return JSON.stringify(sanitizeValue(JSON.parse(summary) as unknown), null, 2) }
  catch { return '摘要格式异常，已停止展示原始内容' }
}

/** 递归删除敏感键，数组与标量保持原结构。 */
function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeValue)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).filter(([key]) => !SENSITIVE_KEYS.has(key.toLowerCase())).map(([key, item]) => [key, sanitizeValue(item)]))
}
