/**
 * 配置状态徽标。
 *
 * 后端核心配置对象统一使用 `0` 和 `1` 表达禁用与启用，页面通过该组件保持
 * 状态文案和视觉层级一致。
 */
import { Badge } from '@/shared/components/ui/badge'

/**
 * 渲染通用配置状态。
 */
export function StatusBadge({ status }: { status: 0 | 1 }) {
  return <Badge variant={status === 1 ? 'secondary' : 'outline'}>{status === 1 ? '启用' : '禁用'}</Badge>
}
