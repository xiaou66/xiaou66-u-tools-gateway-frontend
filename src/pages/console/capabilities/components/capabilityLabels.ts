/**
 * Capability 页面展示文案。
 *
 * 这些映射只服务能力配置页的筛选、表格和表单展示，暂不提升到 ai-config
 * 业务域公共层，避免把单页面语义误判为跨资源通用能力。
 */
import type { CapabilityType, RiskLevel } from '@/features/ai-config/types'

/**
 * 能力类型展示文案。
 */
export const CAPABILITY_TYPE_LABELS: Record<CapabilityType, string> = {
  SKILL: '技能',
  WORKFLOW_SKILL: '工作流技能',
  HTTP_TOOL: 'HTTP 工具',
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
 * 获取能力类型中文标签。
 */
export function capabilityTypeLabel(type: CapabilityType): string {
  return CAPABILITY_TYPE_LABELS[type]
}

/**
 * 获取风险等级中文标签。
 */
export function riskLevelLabel(riskLevel: RiskLevel): string {
  return RISK_LEVEL_LABELS[riskLevel]
}
