/**
 * AI 配置模块类型。
 *
 * 这些类型与后端 VO 字段保持一致，页面层通过类型表达接口契约，避免在组件
 * 内部散落字符串字段和魔法值。
 */
import type { PageParam } from '@/shared/api/types'

/**
 * 启用状态值。
 */
export const STATUS_ENABLE = 1

/**
 * 禁用状态值。
 */
export const STATUS_DISABLE = 0

/**
 * Skill 类型选项。
 */
export const SKILL_TYPES = ['PROMPT', 'SOP', 'WORKFLOW', 'KNOWLEDGE', 'CLIENT_INSTRUCTION'] as const

/**
 * Skill 内容格式选项。
 */
export const CONTENT_FORMATS = ['MARKDOWN', 'YAML', 'JSON', 'TEXT'] as const

/**
 * Capability 风险等级选项。
 */
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const

/**
 * 能力可绑定的资源类型。
 */
export const CAPABILITY_RESOURCE_TYPES = ['SKILL', 'HTTP_TOOL', 'MCP_SERVER', 'MCP_TOOL'] as const

/**
 * 通用启用状态。
 */
export type CommonStatus = typeof STATUS_ENABLE | typeof STATUS_DISABLE

/**
 * Skill 类型。
 */
export type SkillType = (typeof SKILL_TYPES)[number]

/**
 * Skill 内容格式。
 */
export type ContentFormat = (typeof CONTENT_FORMATS)[number]

/**
 * Capability 风险等级。
 */
export type RiskLevel = (typeof RISK_LEVELS)[number]

/**
 * 能力资源类型。
 */
export type CapabilityResourceType = (typeof CAPABILITY_RESOURCE_TYPES)[number]

/**
 * 通用状态更新请求。
 */
export type UpdateStatusRequest = {
  /**
   * 资源 ID。
   */
  id: number
  /**
   * 新状态。
   */
  status: CommonStatus
}

/**
 * 标签字段集合。
 */
export type TagFields = {
  /**
   * 普通标签名称列表。
   */
  tagNames: string[]
  /**
   * 技术栈标签名称列表。
   */
  techStackNames: string[]
}

/**
 * Project 配置响应。
 */
export type AiProject = TagFields & {
  id: number
  key: string
  name: string
  displayName?: string
  description?: string
  defaultScenarioKey?: string
  status: CommonStatus
}

/**
 * Project 创建请求。
 */
export type AiProjectCreateRequest = TagFields & {
  key: string
  name: string
  displayName?: string
  description?: string
  defaultScenarioKey?: string
}

/**
 * Project 更新请求。
 */
export type AiProjectUpdateRequest = AiProjectCreateRequest & {
  id: number
}

/**
 * Project 分页查询请求。
 */
export type AiProjectPageRequest = PageParam & {
  keyword?: string
  status?: CommonStatus
}

/**
 * Scenario 配置响应。
 */
export type AiScenario = TagFields & {
  id: number
  key: string
  name: string
  description?: string
  defaultWorkflowKey?: string
  priority?: number
  status: CommonStatus
}

/**
 * Scenario 创建请求。
 */
export type AiScenarioCreateRequest = TagFields & {
  key: string
  name: string
  description?: string
  defaultWorkflowKey?: string
  priority?: number
}

/**
 * Scenario 更新请求。
 */
export type AiScenarioUpdateRequest = AiScenarioCreateRequest & {
  id: number
}

/**
 * Scenario 分页查询请求。
 */
export type AiScenarioPageRequest = PageParam & {
  keyword?: string
  status?: CommonStatus
}

/**
 * Skill 配置响应。
 */
export type AiSkill = TagFields & {
  id: number
  key: string
  name: string
  type: SkillType
  version: string
  content: string
  contentFormat: ContentFormat
  status: CommonStatus
}

/**
 * Skill 创建请求。
 */
export type AiSkillCreateRequest = TagFields & {
  key: string
  name: string
  type: SkillType
  version: string
  content: string
  contentFormat: ContentFormat
}

/**
 * Skill 更新请求。
 */
export type AiSkillUpdateRequest = AiSkillCreateRequest & {
  id: number
}

/**
 * Skill 分页查询请求。
 */
export type AiSkillPageRequest = PageParam & {
  keyword?: string
  type?: SkillType
  status?: CommonStatus
}

/**
 * Capability 配置响应。
 */
export type AiCapability = TagFields & {
  id: number
  key: string
  name: string
  description?: string
  riskLevel: RiskLevel
  status: CommonStatus
}

/**
 * Capability 创建请求。
 */
export type AiCapabilityCreateRequest = TagFields & {
  key: string
  name: string
  description?: string
  riskLevel: RiskLevel
}

/**
 * Capability 更新请求。
 */
export type AiCapabilityUpdateRequest = AiCapabilityCreateRequest & {
  id: number
}

/**
 * Capability 分页查询请求。
 */
export type AiCapabilityPageRequest = PageParam & {
  keyword?: string
  riskLevel?: RiskLevel
  status?: CommonStatus
}

/**
 * 能力资源关系。
 */
export type CapabilityResourceRelation = {
  resourceType: CapabilityResourceType
  resourceId: number
  priority: number
  required: boolean
  bindingConfigJson?: string
}

/**
 * Project 和 Scenario 绑定请求。
 */
export type ProjectScenarioBindRequest = {
  projectId: number
  scenarioId: number
}

/**
 * Scenario 和 Capability 绑定请求。
 */
export type ScenarioCapabilityBindRequest = {
  scenarioId: number
  capabilityId: number
  priority?: number
}

/**
 * Project 和 Scenario 已绑定关系。
 */
export type ProjectScenarioRelation = {
  /**
   * 已绑定的场景 ID。
   */
  scenarioId: number
}

/**
 * Project 和 Scenario 差异保存请求。
 */
export type ProjectScenarioSyncRequest = {
  /**
   * 项目 ID。
   */
  projectId: number
  /**
   * 本次新增绑定的场景 ID。
   */
  addScenarioIds: number[]
  /**
   * 本次移除绑定的场景 ID。
   */
  removeScenarioIds: number[]
}

/**
 * Scenario 和 Capability 已绑定关系。
 */
export type ScenarioCapabilityRelation = {
  /**
   * 已绑定的能力 ID。
   */
  capabilityId: number
  /**
   * 场景内能力排序优先级。
   */
  priority: number
}

/**
 * 能力 priority 条目。
 */
export type CapabilityPriorityItem = {
  /**
   * 能力 ID。
   */
  capabilityId: number
  /**
   * 场景内能力排序优先级。
   */
  priority: number
}

/**
 * Scenario 和 Capability 差异保存请求。
 */
export type ScenarioCapabilitySyncRequest = {
  /**
   * 场景 ID。
   */
  scenarioId: number
  /**
   * 本次新增绑定的能力及 priority。
   */
  addCapabilities: CapabilityPriorityItem[]
  /**
   * 本次移除绑定的能力 ID。
   */
  removeCapabilityIds: number[]
  /**
   * 本次只调整 priority 的能力。
   */
  updatePriorities: CapabilityPriorityItem[]
}

/**
 * 任务上下文准备请求。
 */
export type PrepareTaskContextRequest = {
  projectKey: string
  task: string
  clientType: string
  explicitScenarioKey?: string
}

/**
 * 已准备好的任务上下文。
 */
export type PreparedTaskContext = {
  project?: { key: string; displayName?: string }
  scenario?: { key: string; name: string }
  skills: Array<{ key: string; version: string; content: string }>
  workflow?: { key: string; content: string }
  availableCapabilities: Array<{ key: string; name: string; type: string; riskLevel: string }>
  blockedCapabilities: Array<{ key: string; name: string; riskLevel: string; reason: string }>
  instructions: string
}
