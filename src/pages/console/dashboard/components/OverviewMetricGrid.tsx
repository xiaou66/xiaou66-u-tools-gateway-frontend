/**
 * Dashboard 指标网格，统一资源规模与最近 24 小时调用口径。
 */
import type { LucideIcon } from 'lucide-react'
import { Boxes, BrainCircuit, CheckCircle2, CircleHelp, FolderKanban, KeyRound, Route, ServerCog, XCircle } from 'lucide-react'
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
}

/** 资源类型展示配置。 */
const resourceMeta: Record<DashboardResourceType, { label: string; icon: LucideIcon }> = {
  PROJECT: { label: 'Project', icon: FolderKanban },
  SCENARIO: { label: 'Scenario', icon: Route },
  SKILL: { label: 'Skill', icon: BrainCircuit },
  CAPABILITY: { label: 'Capability', icon: Boxes },
  MCP_SERVER: { label: 'MCP Server', icon: ServerCog },
  MCP_TOKEN: { label: '有效 Token', icon: KeyRound },
}

/** Dashboard 指标网格属性。 */
export type OverviewMetricGridProps = {
  /** 资源统计。 */
  resources: DashboardResourceSummary[]
  /** 调用统计。 */
  calls: DashboardCallSummary
}

/** 渲染资源与调用指标卡。 */
export function OverviewMetricGrid({ resources, calls }: OverviewMetricGridProps) {
  const metrics = [...resourceMetrics(resources), ...callMetrics(calls)]
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-6">
      {metrics.map((metric) => (
        <MetricCard key={metric.key} metric={metric} />
      ))}
    </div>
  )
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
  const Icon = metric.icon
  return (
    <Card size="sm" className="min-h-28">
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
