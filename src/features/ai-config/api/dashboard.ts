/**
 * Gateway Dashboard API。
 *
 * 页面通过单一聚合接口获取同一时间点的运行概览，避免多个资源请求跨窗口漂移。
 */
import type { DashboardOverview } from '@/features/ai-config/types'
import { apiGet } from '@/shared/api/http'

/** 获取当前 Gateway 运行概览。 */
export function getDashboardOverview(): Promise<DashboardOverview> {
  return apiGet('/admin/ai/dashboard/overview')
}
