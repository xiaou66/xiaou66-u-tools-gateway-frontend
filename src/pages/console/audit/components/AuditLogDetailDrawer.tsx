/**
 * Audit Log 只读详情抽屉。
 *
 * 详情仅展示后端提供的摘要字段，并在渲染前再次移除常见凭证模式，形成前后端
 * 双重敏感信息边界。
 */
import type { AuditLog } from '@/features/ai-config/types'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { AuditStatusBadge } from './AuditLogTable'

const TOKEN_PATTERN = /uai_mcp_[A-Za-z0-9_-]+/g
const HASH_FIELD_PATTERN = /"(?:tokenHash|token|credential|authorization)"\s*:\s*"[^"]*"/gi

/** Audit Log 详情抽屉属性。 */
export type AuditLogDetailDrawerProps = {
  /** 当前打开状态。 */
  open: boolean
  /** 已加载的审计详情。 */
  item: AuditLog | null
  /** 详情加载错误。 */
  error?: string
  /** 关闭或重新打开抽屉。 */
  onOpenChange: (open: boolean) => void
}

/** 渲染只读审计详情。 */
export function AuditLogDetailDrawer({ open, item, error, onOpenChange }: AuditLogDetailDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{item ? `审计详情 #${item.id}` : '审计详情'}</DrawerTitle>
          <DrawerDescription>只读排障摘要，不包含 Token 明文、哈希或完整调用正文。</DrawerDescription>
        </DrawerHeader>
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!item && !error && <p className="text-sm text-muted-foreground">正在加载详情…</p>}
          {item && <AuditDetail item={item} />}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** 渲染审计详情字段组。 */
function AuditDetail({ item }: { item: AuditLog }) {
  return (
    <>
      <DetailSection title="调用定位">
        <DetailField label="状态"><AuditStatusBadge status={item.resultStatus} /></DetailField>
        <DetailField label="时间" value={item.createTime.replace('T', ' ').slice(0, 19)} />
        <DetailField label="客户端" value={item.clientType} />
        <DetailField label="工具" value={item.toolName} />
        <DetailField label="外部工具" value={item.externalToolName} />
        <DetailField label="耗时" value={item.durationMs === undefined ? undefined : `${item.durationMs} ms`} />
      </DetailSection>
      <DetailSection title="权限上下文">
        <DetailField label="Project" value={item.projectKey} />
        <DetailField label="Scenario" value={item.scenarioKey} />
        <DetailField label="Capability" value={item.capabilityKey} />
        <DetailField label="来源" value={item.toolSource} />
        <DetailField label="MCP Server" value={item.serverKey} />
        <DetailField label="Token" value={item.tokenDisplayName} />
      </DetailSection>
      <Summary title="请求摘要" value={item.requestSummary} />
      <Summary title="请求元数据" value={item.requestSummaryJson} />
      <Summary title="响应元数据" value={item.responseSummaryJson} />
      <Summary title="错误摘要" value={item.errorMessage} />
    </>
  )
}

/** 详情字段组属性。 */
type DetailSectionProps = { title: string; children: React.ReactNode }

/** 渲染紧凑详情字段组。 */
function DetailSection({ title, children }: DetailSectionProps) {
  return <section><h3 className="mb-3 text-sm font-semibold">{title}</h3><dl className="grid grid-cols-2 gap-x-5 gap-y-3">{children}</dl></section>
}

/** 单个详情字段属性。 */
type DetailFieldProps = { label: string; value?: string; children?: React.ReactNode }

/** 渲染标签和值，缺失值明确显示短横线。 */
function DetailField({ label, value, children }: DetailFieldProps) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm">{children || value || '-'}</dd></div>
}

/** 渲染经过脱敏的多行摘要。 */
function Summary({ title, value }: { title: string; value?: string }) {
  if (!value) return null
  return <section><h3 className="mb-2 text-sm font-semibold">{title}</h3><pre className="whitespace-pre-wrap break-all rounded-lg bg-muted p-3 text-xs">{redactSensitiveText(value)}</pre></section>
}

/** 移除摘要中误入的常见 Token 与凭证字段。 */
function redactSensitiveText(value: string) {
  return value.replace(TOKEN_PATTERN, '[已脱敏]').replace(HASH_FIELD_PATTERN, '"sensitive":"[已脱敏]"')
}
