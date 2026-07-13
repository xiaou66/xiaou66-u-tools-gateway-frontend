/**
 * 自有 MCP Token API 契约测试。
 *
 * 该文件锁定无需 RBAC 的创建选项端点，避免基础自助页重新依赖后台项目或
 * 场景管理接口。
 */
import { describe, expect, it, vi } from 'vitest'
import { apiGet } from '@/shared/api/http'
import * as mcpTokensApi from './mcpTokens'

vi.mock('@/shared/api/http', () => ({
  apiDelete: vi.fn(),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPut: vi.fn(),
}))

describe('MCP Token 创建选项 API', () => {
  /** 创建选项必须使用登录用户自助端点，不能请求后台配置分页。 */
  it('调用安全的 create-options 端点', async () => {
    const api = mcpTokensApi as typeof mcpTokensApi & {
      listMcpTokenCreateOptions?: () => Promise<unknown>
    }
    expect(api.listMcpTokenCreateOptions).toBeTypeOf('function')
    if (!api.listMcpTokenCreateOptions) {
      return
    }

    vi.mocked(apiGet).mockResolvedValue([])
    await api.listMcpTokenCreateOptions()

    expect(apiGet).toHaveBeenCalledWith('/app/ai/mcp-tokens/create-options')
  })
})
