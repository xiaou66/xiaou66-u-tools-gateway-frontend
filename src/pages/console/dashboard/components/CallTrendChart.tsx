/**
 * 最近 7 天调用趋势图，使用两条实线区分总调用和异常调用。
 */
import { CartesianGrid, Line, LineChart, XAxis } from 'recharts'
import type { DashboardDailyTrend } from '@/features/ai-config/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/shared/components/ui/chart'

const chartConfig = {
  total: { label: '总调用', color: 'var(--chart-2)' },
  failed: { label: '异常', color: 'var(--destructive)' },
} satisfies ChartConfig

/** 调用趋势图属性。 */
export type CallTrendChartProps = {
  /** 最近 7 个自然日数据。 */
  data: DashboardDailyTrend[]
}

/** 渲染稳定高度的调用趋势图。 */
export function CallTrendChart({ data }: CallTrendChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>7 天调用趋势</CardTitle>
        <CardDescription>总调用与失败、结果未知调用</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-64 w-full aspect-auto">
          <LineChart data={data} accessibilityLayer margin={{ left: 8, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={formatDate} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line dataKey="total" type="monotone" stroke="var(--color-total)" strokeWidth={2} dot={false} />
            <Line dataKey="failed" type="monotone" stroke="var(--color-failed)" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

/** 将 ISO 日期压缩为月日标签。 */
function formatDate(value: string) {
  return value.slice(5)
}
