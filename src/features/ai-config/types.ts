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
 * 全局 MCP Access Token 管理元数据。
 *
 * 该类型严格排除明文 Token、摘要和外部凭据，只允许管理员查看禁用决策所需
 * 的归属、绑定、状态与使用时间信息。
 */
export type AdminMcpAccessToken = {
  /** Token 主键。 */
  id: number
  /** Token 所属用户主键。 */
  userId: number
  /** Token 展示名称。 */
  name: string
  /** 绑定项目主键。 */
  projectId: number
  /** 可选绑定场景主键。 */
  scenarioId?: number
  /** 当前启用状态。 */
  status: CommonStatus
  /** 可选过期时间。 */
  expiresAt?: string
  /** 最近一次使用时间。 */
  lastUsedTime?: string
  /** 最近一次来源 IP。 */
  lastUsedIp?: string
  /** Token 创建时间。 */
  createTime: string
}

/** 全局 MCP Token 服务端分页筛选。 */
export type AdminMcpAccessTokenPageRequest = PageParam & {
  /** 可选所属用户主键。 */
  userId?: number
  /** 可选启用状态。 */
  status?: CommonStatus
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

/** MCP Token 创建页可读取的安全场景选项。 */
export type McpTokenCreateScenarioOption = {
  /** 场景主键，创建 Token 时提交。 */
  id: number
  /** 场景稳定标识，仅用于界面辨识。 */
  key: string
  /** 场景名称。 */
  name: string
}

/** MCP Token 创建页可读取的安全项目选项。 */
export type McpTokenCreateProjectOption = {
  /** 项目主键，创建 Token 时提交。 */
  id: number
  /** 项目稳定标识，仅用于界面辨识。 */
  key: string
  /** 项目名称。 */
  name: string
  /** 项目展示名称。 */
  displayName?: string
  /** 当前项目已绑定且启用的场景。 */
  scenarios: McpTokenCreateScenarioOption[]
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
  /** 资源类型。 */
  type: DashboardResourceType
  /** 当前有效数量。 */
  available: number
  /** 未删除资源总数。 */
  total: number
}

/** Dashboard 最近 24 小时调用统计。 */
export type DashboardCallSummary = {
  /** 三态调用总量。 */
  total: number
  /** 成功调用量。 */
  success: number
  /** 明确失败调用量。 */
  failed: number
  /** 结果未知调用量。 */
  unknown: number
  /** 内置工具调用量。 */
  builtin: number
  /** 外部 MCP 工具调用量。 */
  externalMcp: number
  /** 成功率；无调用时为空。 */
  successRate: number | null
}

/** Dashboard 单日调用趋势。 */
export type DashboardDailyTrend = {
  /** 部署时区自然日。 */
  date: string
  /** 当日三态调用总量。 */
  total: number
  /** 当日明确失败量。 */
  failed: number
}

/** Dashboard 最近审计安全摘要。 */
export type DashboardRecentAudit = {
  /** 审计主键。 */
  id: number
  /** 调用时间。 */
  createTime: string
  /** Project 稳定标识。 */
  projectKey?: string
  /** Scenario 稳定标识。 */
  scenarioKey?: string
  /** Gateway 工具名称。 */
  toolName: string
  /** 工具来源。 */
  toolSource?: string
  /** 调用耗时。 */
  durationMs?: number | null
  /** 统一结果状态。 */
  resultStatus: 'SUCCESS' | 'FAILED' | 'UNKNOWN'
  /** 安全错误摘要。 */
  errorMessage?: string
}

/** Dashboard MCP Server 同步状态。 */
export type DashboardMcpServerSummary = {
  /** Server 主键。 */
  id: number
  /** Server 稳定标识。 */
  key: string
  /** Server 名称。 */
  name: string
  /** 启用状态。 */
  status: CommonStatus
  /** 最近同步时间。 */
  lastSyncTime?: string
  /** 最近同步结果。 */
  lastSyncStatus?: 'SUCCESS' | 'FAILED'
  /** 最近同步错误摘要。 */
  lastSyncError?: string
}

/** Gateway 运行概览响应。 */
export type DashboardOverview = {
  /** 控制台用户启用数与总数。 */
  users: {
    /** 当前启用用户数。 */
    enabled: number
    /** 用户总数。 */
    total: number
  }
  /** 资源规模摘要。 */
  resources: DashboardResourceSummary[]
  /** 最近 24 小时调用摘要。 */
  callSummary: DashboardCallSummary
  /** 最近七个自然日趋势。 */
  dailyTrend: DashboardDailyTrend[]
  /** 最近调用。 */
  recentCalls: DashboardRecentAudit[]
  /** 最近失败与结果未知调用。 */
  recentFailures: DashboardRecentAudit[]
  /** MCP Server 同步摘要。 */
  mcpServers: DashboardMcpServerSummary[]
  /** 聚合生成时间。 */
  generatedAt: string
}

/** 审计调用结果状态。 */
export type AuditResultStatus = 'SUCCESS' | 'FAILED' | 'UNKNOWN'

/** 审计工具来源。 */
export type AuditToolSource = 'BUILTIN' | 'EXTERNAL_MCP'

/** 审计资源筛选候选字段。 */
export type AuditFilterField = 'project' | 'scenario' | 'token' | 'server' | 'tool'

/** 审计筛选候选安全摘要。 */
export type AuditFilterOption = {
  /** 可提交给审计分页接口的稳定值。 */
  value: string
  /** 面向用户的中文或原始名称。 */
  label: string
  /** 当前资源不存在时标记历史删除项。 */
  deleted?: boolean
  /** 候选最近出现时间。 */
  lastSeenAt?: string
}

/** 审计筛选候选分页请求。 */
export type AuditFilterOptionsRequest = PageParam & {
  /** 要查询的候选字段。 */
  field: AuditFilterField
  /** 当前搜索关键词。 */
  keyword?: string
  /** Project 历史 key 联动条件。 */
  projectKey?: string
  /** Scenario 历史 key 联动条件。 */
  scenarioKey?: string
  /** 工具来源联动条件。 */
  toolSource?: AuditToolSource
  /** MCP Server 历史 key 联动条件。 */
  serverKey?: string
}

/** 管理台只读审计记录，不包含 Token 明文、哈希或完整调用正文。 */
export type AuditLog = {
  /** 审计主键。 */
  id: number
  /** 调用用户主键。 */
  userId?: number
  /** 客户端类型。 */
  clientType?: string
  /** Gateway 工具名称。 */
  toolName: string
  /** Project 稳定标识。 */
  projectKey?: string
  /** Scenario 稳定标识。 */
  scenarioKey?: string
  /** Capability 稳定标识。 */
  capabilityKey?: string
  /** 工具来源。 */
  toolSource?: AuditToolSource
  /** Token 主键。 */
  tokenId?: number
  /** Token 安全展示名称。 */
  tokenDisplayName?: string
  /** 外部 MCP Server 标识。 */
  serverKey?: string
  /** 外部原始工具名。 */
  externalToolName?: string
  /** 调用耗时。 */
  durationMs?: number | null
  /** 人类可读请求摘要。 */
  requestSummary?: string
  /** 请求元数据安全摘要。 */
  requestSummaryJson?: string
  /** 响应元数据安全摘要。 */
  responseSummaryJson?: string
  /** 统一结果状态。 */
  resultStatus: AuditResultStatus
  /** 安全错误摘要。 */
  errorMessage?: string
  /** 调用时间。 */
  createTime: string
}

/** 审计日志服务端分页和组合筛选请求。 */
export type AuditLogPageRequest = PageParam & {
  /** 查询开始时间。 */
  startTime?: string
  /** 查询结束时间。 */
  endTime?: string
  /** Project 精确筛选。 */
  projectKey?: string
  /** Scenario 精确筛选。 */
  scenarioKey?: string
  /** Token 主键筛选。 */
  tokenId?: number
  /** 工具来源筛选。 */
  toolSource?: AuditToolSource
  /** MCP Server 筛选。 */
  serverKey?: string
  /** 工具名称筛选。 */
  toolName?: string
  /** 结果状态筛选。 */
  resultStatus?: AuditResultStatus
}
