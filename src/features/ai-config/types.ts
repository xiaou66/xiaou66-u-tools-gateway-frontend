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
 * Capability 风险等级选项。
 */
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const

/**
 * 能力可绑定的资源类型。
 */
export const CAPABILITY_RESOURCE_TYPES = ['SKILL', 'HTTP_TOOL', 'MCP_SERVER', 'MCP_TOOL'] as const

/**
 * 外部 MCP Server transport 类型。
 */
export const MCP_TRANSPORTS = ['STREAMABLE_HTTP', 'SSE'] as const

/**
 * 通用启用状态。
 */
export type CommonStatus = typeof STATUS_ENABLE | typeof STATUS_DISABLE

/**
 * Capability 风险等级。
 */
export type RiskLevel = (typeof RISK_LEVELS)[number]

/**
 * 能力资源类型。
 */
export type CapabilityResourceType = (typeof CAPABILITY_RESOURCE_TYPES)[number]

/**
 * 外部 MCP Server transport。
 */
export type McpTransport = (typeof MCP_TRANSPORTS)[number]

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
  expiresAt?: string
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
 * 外部 MCP Server 配置响应。
 */
export type AiMcpServer = {
  id: number
  key: string
  name: string
  transport: McpTransport
  endpoint?: string
  configJson?: string
  credentialConfigured: boolean
  riskLevel: RiskLevel
  status: CommonStatus
  lastSyncTime?: string
  lastSyncStatus?: string
  lastSyncError?: string
}

/**
 * 外部 MCP Tool 快照。
 */
export type AiMcpTool = {
  id: number
  serverId: number
  name: string
  exposedName: string
  displayName?: string
  description?: string
  inputSchemaJson?: string
  riskLevel: RiskLevel
  status: CommonStatus
  syncState: 'CURRENT' | 'REMOVED' | 'WARNING'
  lastSyncTime?: string
}

/**
 * 外部 MCP Server 创建请求。
 */
export type AiMcpServerCreateRequest = {
  key: string
  name: string
  transport: McpTransport
  endpoint?: string
  configJson?: string
  encryptedCredentialJson?: string
  riskLevel: RiskLevel
}

/**
 * 外部 MCP Server 更新请求。
 */
export type AiMcpServerUpdateRequest = AiMcpServerCreateRequest & {
  id: number
  clearCredential?: boolean
}

/**
 * MCP Server 物理删除影响统计。
 */
export type AiMcpServerDeleteImpact = {
  toolCount: number
  serverRelationCount: number
  toolRelationCount: number
  affectedCapabilityCount: number
}

/**
 * 用户 MCP Access Token 元数据。
 */
export type AiMcpAccessToken = {
  id: number
  name: string
  projectId: number
  scenarioId?: number
  status: CommonStatus
  expiresAt?: string
  createTime?: string
  lastUsedTime?: string
  lastUsedIp?: string
}

/**
 * 创建用户 MCP Access Token 请求。
 */
export type AiMcpAccessTokenCreateRequest = {
  name: string
  projectId: number
  scenarioId?: number
  expiresAt?: string
}

/**
 * 创建用户 MCP Access Token 响应，包含只展示一次的明文 token。
 */
export type CreatedMcpAccessToken = AiMcpAccessToken & {
  plainToken: string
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
 * Scenario 和 Capability priority 单项更新请求。
 */
export type ScenarioCapabilityPriorityUpdateRequest = {
  /**
   * 场景 ID。
   */
  scenarioId: number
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

/**
 * Skill Source 来源类型。
 */
export type SkillSourceType = 'GITHUB' | 'LOCAL' | 'MANUAL'

/**
 * 运行态 Skill 来源类型。
 */
export type SkillOriginType = 'SYNCED' | 'CUSTOM'

/**
 * Skill Source 和 Entry 状态。
 */
export type SkillSourceUpdateStatus =
  | 'CURRENT'
  | 'WARNING'
  | 'INVALID'
  | 'CHECK_FAILED'
  | 'VALID'
  | 'DUPLICATE'
  | 'UPDATE_AVAILABLE'
  | 'CONFLICT'
  | 'UPSTREAM_REMOVED'

/**
 * GitHub Skill Source 导入请求。
 */
export type ImportGithubSkillSourceRequest = {
  sourceKey: string
  name: string
  repoUrl: string
  branchOrTag: string
}

/**
 * Skill Source 响应。
 */
export type SkillSource = {
  id: number
  sourceKey: string
  name: string
  sourceType: SkillSourceType
  repoUrl?: string
  branchOrTag?: string
  currentCommitSha?: string
  latestCommitSha?: string
  manifestType?: 'CLAUDE_PLUGIN' | 'CODEX_PLUGIN' | 'NONE'
  manifestPath?: string
  adapterType?: 'CLAUDE_PLUGIN' | 'CODEX_PLUGIN' | 'RECURSIVE_SCAN'
  scanStatus: SkillSourceUpdateStatus
  lastScanReportId?: number
}

/**
 * Skill Entry 响应。
 */
export type SkillEntry = {
  id: number
  sourceId: number
  entryKey: string
  name: string
  description?: string
  relativePath: string
  declaredVersion?: string
  metadataQuality?: string
  issueStatus?: SkillSourceUpdateStatus
  issueSummary?: string
  latestSnapshotId?: number
  installedSkillId?: number
  updateStatus: SkillSourceUpdateStatus
}

/**
 * 运行态 Skill 响应。
 */
export type InstalledSkill = {
  id: number
  skillKey: string
  name: string
  originType: SkillOriginType
  editMode?: string
  sourceId?: number
  entryId?: number
  snapshotId?: number
  previousSnapshotId?: number
  localStatus?: string
  updateStatus?: SkillSourceUpdateStatus
  status: CommonStatus
}

/**
 * Skill 文件 diff。
 */
export type SkillFileDiff = {
  relativePath: string
  changeType: 'ADDED' | 'MODIFIED' | 'DELETED'
  oldHash?: string
  newHash?: string
}

/**
 * Skill Entry diff。
 */
export type SkillEntryDiff = {
  entryId?: number
  entryKey: string
  status: SkillSourceUpdateStatus | 'ADDED'
  files: SkillFileDiff[]
}

/**
 * Skill Source diff。
 */
export type SkillSourceDiff = {
  sourceId: number
  currentCommitSha?: string
  targetCommitSha?: string
  updateAvailable: boolean
  entries: SkillEntryDiff[]
}

/**
 * 应用 Skill Source 更新请求。
 */
export type ApplySkillSourceUpdateRequest = {
  sourceId: number
  targetCommitSha: string
  entryIds: number[]
}

/**
 * 回退运行态 Skill 请求。
 */
export type RollbackSkillSourceRequest = {
  installedSkillId: number
}

/**
 * 同步 Skill 文件覆盖请求。
 */
export type UpdateInstalledSkillFileRequest = {
  installedSkillId: number
  relativePath: string
  textContent: string
}

/**
 * 创建自建 Skill 草稿请求。
 */
export type CreateSkillDraftRequest = {
  installedSkillId: number
  origin?: 'MANUAL' | 'AI_GENERATED'
}

/**
 * 保存自建 Skill 草稿文件请求。
 */
export type UpsertSkillDraftFileRequest = {
  draftId: number
  relativePath: string
  textContent: string
}

/**
 * 删除自建 Skill 草稿文件请求。
 */
export type DeleteSkillDraftFileRequest = {
  draftId: number
  relativePath: string
}

/**
 * Runtime Manifest 响应。
 */
export type SkillRuntimeManifest = {
  manifestEtag: string
  contextFingerprint: string
  policyVersion: string
  expiresAt: string
  revalidateAfter: string
  skills: SkillRuntimeItem[]
}

/**
 * Runtime Manifest 中的 Skill。
 */
export type SkillRuntimeItem = {
  installedSkillId: number
  skillKey: string
  name: string
  originType: SkillOriginType
  snapshotId: number
  directoryHash: string
  files: SkillRuntimeFile[]
  policy: SkillRuntimePolicy
}

/**
 * Runtime Manifest 文件引用。
 */
export type SkillRuntimeFile = {
  relativePath: string
  contentHash: string
  contentRef: string
  sizeBytes: number
  contentType: string
  executable: boolean
}

/**
 * Runtime 脚本执行策略。
 */
export type SkillRuntimePolicy = {
  allowScripts: boolean
  allowedPathsJson: string
}

/** Dashboard 支持的资源统计类型。 */
export type DashboardResourceType = 'PROJECT' | 'SCENARIO' | 'SKILL' | 'CAPABILITY' | 'MCP_SERVER' | 'MCP_TOKEN'

/** Dashboard 资源有效数与总数。 */
export type DashboardResourceSummary = {
  type: DashboardResourceType
  available: number
  total: number
}

/** Dashboard 最近 24 小时调用统计。 */
export type DashboardCallSummary = {
  total: number
  success: number
  failed: number
  unknown: number
  builtin: number
  externalMcp: number
  successRate: number | null
}

/** Dashboard 单日调用趋势。 */
export type DashboardDailyTrend = {
  date: string
  total: number
  failed: number
}

/** Dashboard 最近审计安全摘要。 */
export type DashboardRecentAudit = {
  id: number
  createTime: string
  projectKey?: string
  scenarioKey?: string
  toolName: string
  toolSource?: string
  durationMs?: number | null
  resultStatus: 'SUCCESS' | 'FAILED' | 'UNKNOWN'
  errorMessage?: string
}

/** Dashboard MCP Server 同步状态。 */
export type DashboardMcpServerSummary = {
  id: number
  key: string
  name: string
  status: CommonStatus
  lastSyncTime?: string
  lastSyncStatus?: 'SUCCESS' | 'FAILED'
  lastSyncError?: string
}

/** Gateway 运行概览响应。 */
export type DashboardOverview = {
  resources: DashboardResourceSummary[]
  callSummary: DashboardCallSummary
  dailyTrend: DashboardDailyTrend[]
  recentCalls: DashboardRecentAudit[]
  recentFailures: DashboardRecentAudit[]
  mcpServers: DashboardMcpServerSummary[]
  generatedAt: string
}

/** 审计调用结果状态。 */
export type AuditResultStatus = 'SUCCESS' | 'FAILED' | 'UNKNOWN'

/** 审计工具来源。 */
export type AuditToolSource = 'BUILTIN' | 'EXTERNAL_MCP'

/** 管理台只读审计记录，不包含 Token 明文、哈希或完整调用正文。 */
export type AuditLog = {
  id: number
  userId?: number
  clientType?: string
  toolName: string
  projectKey?: string
  scenarioKey?: string
  capabilityKey?: string
  toolSource?: AuditToolSource
  tokenId?: number
  tokenDisplayName?: string
  serverKey?: string
  externalToolName?: string
  durationMs?: number | null
  requestSummary?: string
  requestSummaryJson?: string
  responseSummaryJson?: string
  resultStatus: AuditResultStatus
  errorMessage?: string
  createTime: string
}

/** 审计日志服务端分页和组合筛选请求。 */
export type AuditLogPageRequest = PageParam & {
  startTime?: string
  endTime?: string
  projectKey?: string
  scenarioKey?: string
  tokenId?: number
  toolSource?: AuditToolSource
  serverKey?: string
  toolName?: string
  resultStatus?: AuditResultStatus
}
