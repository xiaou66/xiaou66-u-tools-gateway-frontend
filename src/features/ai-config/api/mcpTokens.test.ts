/**
 * 自有 MCP Token API 契约测试。
 *
 * 该文件锁定无需 RBAC 的创建选项端点，避免基础自助页重新依赖后台项目或
 * 场景管理接口。
 */
import { describe, expect, it, vi } from 'vitest'
import { apiGet, apiPut } from '@/shared/api/http'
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

  /** 全局管理分页必须完整透传服务端筛选字段。 */
  it('调用全部用户 Token 分页端点', async () => {
    const api = mcpTokensApi as typeof mcpTokensApi & {
      pageAllMcpTokens?: (query: { pageNo: number; pageSize: number; userId?: number; status?: number }) => Promise<unknown>
    }
    expect(api.pageAllMcpTokens).toBeTypeOf('function')
    if (!api.pageAllMcpTokens) return

    vi.mocked(apiGet).mockResolvedValue({ list: [], total: 0 })
    await api.pageAllMcpTokens({ pageNo: 2, pageSize: 20, userId: 7, status: 1 })

    expect(apiGet).toHaveBeenCalledWith('/admin/ai/mcp-tokens/page-all', {
      pageNo: 2,
      pageSize: 20,
      userId: 7,
      status: 1,
    })
  })

  /** 管理员禁用任意 Token 只能提交主键，不得携带敏感字段。 */
  it('调用任意 Token 禁用端点', async () => {
    const api = mcpTokensApi as typeof mcpTokensApi & {
      disableAnyMcpToken?: (id: number) => Promise<boolean>
    }
    expect(api.disableAnyMcpToken).toBeTypeOf('function')
    if (!api.disableAnyMcpToken) return

    vi.mocked(apiPut).mockResolvedValue(true)
    await api.disableAnyMcpToken(91)

    expect(apiPut).toHaveBeenCalledWith('/admin/ai/mcp-tokens/disable-any?id=91')
  })
})
