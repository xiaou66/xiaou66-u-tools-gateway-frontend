/**
 * 用户 MCP Access Token API。
 */
import { apiDelete, apiGet, apiPost, apiPut } from '@/shared/api/http'
import type {
  AiMcpAccessToken,
  AiMcpAccessTokenCreateRequest,
  CreatedMcpAccessToken,
} from '@/features/ai-config/types'

/**
 * 查询当前用户的 MCP Token 元数据。
 */
export function listMcpTokens(): Promise<AiMcpAccessToken[]> {
  return apiGet('/app/ai/mcp-tokens/list')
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
