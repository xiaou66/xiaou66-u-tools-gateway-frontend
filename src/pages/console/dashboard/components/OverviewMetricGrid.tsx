/**
 * Dashboard 指标网格，统一资源规模与最近 24 小时调用口径。
 */
import type { LucideIcon } from 'lucide-react'
import { Boxes, BrainCircuit, CheckCircle2, CircleHelp, FolderKanban, KeyRound, Route, ServerCog, UserRound, XCircle } from 'lucide-react'
import { Link } from 'react-router'
import type { DashboardCallSummary, DashboardResourceSummary, DashboardResourceType } from '@/features/ai-config/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'

/** 指标卡展示模型。 */
type MetricItem = {
  /** 稳定渲染标识。 */
  key: string
  /** 指标名称。 */
  label: string
  /** 主数值。 */
  value: string
  /** 补充口径。 */
  detail: string
  /** 语义图标。 */
  icon: LucideIcon
  /** 资源管理入口；调用指标不提供跳转。 */
  href?: string
  /** 资源管理入口的无障碍名称。 */
  managementLabel?: string
}

/** 资源类型展示配置。 */
const resourceMeta: Record<DashboardResourceType, { label: string; icon: LucideIcon; href: string; managementLabel: string }> = {
  PROJECT: { label: '项目', icon: FolderKanban, href: '/console/projects', managementLabel: '查看项目管理' },
  SCENARIO: { label: '场景', icon: Route, href: '/console/scenarios', managementLabel: '查看场景管理' },
  SKILL: { label: 'Skill', icon: BrainCircuit, href: '/console/skills', managementLabel: '查看 Skill 管理' },
  CAPABILITY: { label: '能力', icon: Boxes, href: '/console/capabilities', managementLabel: '查看能力管理' },
  MCP_SERVER: { label: 'MCP Server', icon: ServerCog, href: '/console/mcp-servers', managementLabel: '查看 MCP Server 管理' },
  MCP_TOKEN: { label: '有效 Token', icon: KeyRound, href: '/console/mcp-tokens', managementLabel: '查看有效 Token 管理' },
}

/** Dashboard 指标网格属性。 */
export type OverviewMetricGridProps = {
  /** 用户启用数与总数。 */
  users: { enabled: number; total: number }
  /** 资源统计。 */
  resources: DashboardResourceSummary[]
  /** 调用统计。 */
  calls: DashboardCallSummary
  /** 是否可以进入用户管理页。 */
  canReadUsers: boolean
}

/** 渲染资源与调用指标卡。 */
export function OverviewMetricGrid({ users, resources, calls, canReadUsers }: OverviewMetricGridProps) {
  const metrics = [userMetric(users, canReadUsers), ...resourceMetrics(resources), ...callMetrics(calls)]
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-6">
      {metrics.map((metric) => (
        <MetricCard key={metric.key} metric={metric} />
      ))}
    </div>
  )
}

/** 构建用户指标，仅在有读权限时提供管理页链接。 */
function userMetric(users: OverviewMetricGridProps['users'], canReadUsers: boolean): MetricItem {
  return {
    key: 'USERS',
    label: '用户',
    value: String(users.enabled),
    detail: `总计 ${users.total}`,
    icon: UserRound,
    href: canReadUsers ? '/console/users' : undefined,
    managementLabel: canReadUsers ? '查看用户管理' : undefined,
  }
}

/** 将资源接口数据转换为稳定顺序的指标。 */
function resourceMetrics(resources: DashboardResourceSummary[]): MetricItem[] {
  const byType = new Map(resources.map((item) => [item.type, item]))
  return (Object.keys(resourceMeta) as DashboardResourceType[]).map((type) => {
    const value = byType.get(type)
    const meta = resourceMeta[type]
    return {
      key: type,
      label: meta.label,
      value: String(value?.available ?? 0),
      detail: `总计 ${value?.total ?? 0}`,
      icon: meta.icon,
      href: meta.href,
      managementLabel: meta.managementLabel,
    }
  })
}

/** 构建最近 24 小时调用指标。 */
function callMetrics(calls: DashboardCallSummary): MetricItem[] {
  const successRate = calls.successRate === null ? '暂无数据' : `${(calls.successRate * 100).toFixed(1)}%`
  return [
    { key: 'CALL_TOTAL', label: '24 小时调用', value: String(calls.total), detail: `外部 ${calls.externalMcp}`, icon: CircleHelp },
    { key: 'CALL_SUCCESS', label: '成功', value: String(calls.success), detail: successRate, icon: CheckCircle2 },
    { key: 'CALL_FAILED', label: '失败', value: String(calls.failed), detail: '需要处理', icon: XCircle },
    { key: 'CALL_UNKNOWN', label: '结果未知', value: String(calls.unknown), detail: '禁止自动重试', icon: CircleHelp },
  ]
}

/** 渲染单个固定高度指标卡。 */
function MetricCard({ metric }: { metric: MetricItem }) {
  if (metric.href) {
    return (
      <Link to={metric.href} aria-label={metric.managementLabel} className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <MetricCardContent metric={metric} interactive />
      </Link>
    )
  }
  return <MetricCardContent metric={metric} />
}

/** 渲染指标卡内容，资源入口增加明确悬停反馈。 */
function MetricCardContent({ metric, interactive = false }: { metric: MetricItem; interactive?: boolean }) {
  const Icon = metric.icon
  return (
    <Card size="sm" className={interactive ? 'min-h-28 transition-colors hover:bg-muted/40' : 'min-h-28'}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-sm">
          <span>{metric.label}</span>
          <Icon className="text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <span className="text-2xl font-semibold tabular-nums">{metric.value}</span>
        <span className="text-xs text-muted-foreground">{metric.detail}</span>
      </CardContent>
    </Card>
  )
}
