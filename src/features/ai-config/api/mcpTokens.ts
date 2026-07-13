/**
 * 用户 MCP Access Token API。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type {
  AiMcpAccessToken,
  AiMcpAccessTokenCreateRequest,
  CreatedMcpAccessToken,
  McpTokenCreateProjectOption,
} from '@/features/ai-config/types'

/**
 * 查询当前用户的 MCP Token 元数据。
 */
export function listMcpTokens(): Promise<AiMcpAccessToken[]> {
  return apiGet('/app/ai/mcp-tokens/list')
}

/**
 * 查询当前用户创建 Token 所需的安全项目与场景选项。
 *
 * 该端点只要求有效登录态，不依赖后台项目或场景读取权限。
 */
export function listMcpTokenCreateOptions(): Promise<McpTokenCreateProjectOption[]> {
  return apiGet('/app/ai/mcp-tokens/create-options')
}

/**
 * 创建当前用户 MCP Token。
 */
export function createMcpToken(body: AiMcpAccessTokenCreateRequest): Promise<CreatedMcpAccessToken> {
  return apiPost('/app/ai/mcp-tokens/create', body)
}

/**
 * 禁用当前用户 MCP Token。
 */
export function disableMcpToken(id: number): Promise<boolean> {
  return apiPut(`/app/ai/mcp-tokens/disable?id=${id}`)
}

/**
 * 删除当前用户 MCP Token。
 */
export function deleteMcpToken(id: number): Promise<boolean> {
  return apiDelete('/app/ai/mcp-tokens/delete', { query: { id } })
}
