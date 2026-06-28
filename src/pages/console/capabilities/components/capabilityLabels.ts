/**
 * Capability 页面展示文案。
 *
 * 这些映射服务能力配置页的筛选、表格和资源绑定抽屉展示。能力本体不再区分资源类型，
 * 资源类型只用于能力资源关系。
 */
import type { CapabilityResourceType, RiskLevel } from '@/features/ai-config/types'

/**
 * 能力资源类型展示文案。
 */
export const CAPABILITY_RESOURCE_TYPE_LABELS: Record<CapabilityResourceType, string> = {
  SKILL: '技能',
  HTTP_TOOL: 'HTTP 工具',
  MCP_SERVER: 'MCP 服务',
  MCP_TOOL: 'MCP 工具',
}

/**
 * 风险等级展示文案。
 */
export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '严重',
}

/**
 * 获取风险等级中文标签。
 */
export function riskLevelLabel(riskLevel: RiskLevel): string {
  return RISK_LEVEL_LABELS[riskLevel]
}
