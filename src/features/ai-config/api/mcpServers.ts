/**
 * 外部 MCP Server 管理 API。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiMcpServer,
  AiMcpServerCreateRequest,
  AiMcpServerDeleteImpact,
  AiMcpServerUpdateRequest,
  AiMcpTool,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

/**
 * 分页查询外部 MCP Server。
 */
export function pageMcpServers(query: { pageNo: number; pageSize: number }): Promise<PageResult<AiMcpServer>> {
  return apiGet('/admin/ai/mcp-servers/page', query)
}

/**
 * 创建外部 MCP Server。
 */
export function createMcpServer(body: AiMcpServerCreateRequest): Promise<number> {
  return apiPost('/admin/ai/mcp-servers/create', body)
}

/**
 * 更新外部 MCP Server。
 */
export function updateMcpServer(body: AiMcpServerUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/mcp-servers/update', body)
}

/**
 * 更新外部 MCP Server 状态。
 */
export function updateMcpServerStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/mcp-servers/update-status', body)
}

/**
 * 手动同步外部 MCP Server tools/list。
 */
export function syncMcpServerTools(serverId: number): Promise<boolean> {
  return apiPost(`/admin/ai/mcp-servers/sync-tools?serverId=${serverId}`)
}

/**
 * 查询外部 MCP Server 工具快照。
 */
export function listMcpTools(serverId: number): Promise<AiMcpTool[]> {
  return apiGet('/admin/ai/mcp-servers/tools', { serverId })
}

/**
 * 查询物理删除影响范围。
 */
export function getMcpServerDeleteImpact(id: number): Promise<AiMcpServerDeleteImpact> {
  return apiGet('/admin/ai/mcp-servers/delete-impact', { id })
}

/**
 * 确认后物理删除 Server、工具快照和 Capability 关系。
 */
export function deleteMcpServer(id: number): Promise<boolean> {
  return apiDelete('/admin/ai/mcp-servers/delete', { query: { id } })
}
