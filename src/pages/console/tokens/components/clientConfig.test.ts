/**
 * MCP 客户端配置测试，固定 Codex 与 Claude Code 的官方传输边界。
 */
import { describe, expect, it } from 'vitest'
import { availableTransports, buildMcpClientConfig } from './clientConfig'

describe('MCP 客户端配置', () => {
  /** Codex 官方只支持远程 Streamable HTTP，不展示旧 SSE。 */
  it('只向 Codex 提供 Streamable HTTP', () => {
    expect(availableTransports('codex')).toEqual(['STREAMABLE_HTTP'])
  })

  /** Codex 配置无论页面之前选择什么，都只能指向单一 MCP Endpoint。 */
  it('Codex 配置始终指向 /mcp', () => {
    const config = buildMcpClientConfig({
      client: 'codex',
      transport: 'STREAMABLE_HTTP',
      origin: 'https://gateway.test',
      token: 'uai_mcp_test',
    })

    expect(config).toContain('url = "https://gateway.test/mcp"')
    expect(config).not.toContain('/sse')
  })

  /** Claude Code 继续保留旧 SSE 兼容配置，不改变已有内部用户入口。 */
  it('Claude Code 可以生成 SSE 兼容配置', () => {
    const config = buildMcpClientConfig({
      client: 'claude',
      transport: 'SSE',
      origin: 'https://gateway.test',
      token: 'uai_mcp_test',
    })

    expect(config).toContain('"type": "sse"')
    expect(config).toContain('"url": "https://gateway.test/sse"')
  })
})
