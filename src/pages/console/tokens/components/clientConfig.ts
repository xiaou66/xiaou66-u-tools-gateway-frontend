/**
 * MCP 客户端配置生成器。
 *
 * 该模块集中约束真实客户端支持矩阵：Codex 只接受 Streamable HTTP，
 * Claude Code 继续保留旧 SSE 兼容入口。纯函数边界便于自动验证生成结果。
 */

/** 支持的客户端类型。 */
export type McpClient = 'claude' | 'codex'

/** 管理台允许生成的远程 MCP Transport。 */
export type McpTransport = 'STREAMABLE_HTTP' | 'SSE'

/** 客户端配置生成参数。 */
export type ClientConfigOptions = {
  /** 目标客户端。 */
  client: McpClient
  /** 页面选择的 Transport。 */
  transport: McpTransport
  /** Gateway 浏览器来源地址。 */
  origin: string
  /** 创建后只展示一次的 MCP Token。 */
  token: string
}

/**
 * 返回目标客户端真实支持的远程 Transport。
 */
export function availableTransports(client: McpClient): McpTransport[] {
  return client === 'codex' ? ['STREAMABLE_HTTP'] : ['STREAMABLE_HTTP', 'SSE']
}

/**
 * 生成可以直接复制的客户端配置。
 *
 * Codex 分支不信任外部传入的 Transport，始终固定 `/mcp`，避免后续调用者
 * 绕过页面选项重新产生不可用的 SSE 配置。
 */
export function buildMcpClientConfig(options: ClientConfigOptions): string {
  if (options.client === 'codex') {
    return buildCodexConfig(options.origin, options.token)
  }
  return buildClaudeConfig(options)
}

/** 生成 Codex TOML 配置。 */
function buildCodexConfig(origin: string, token: string): string {
  return [
    '[mcp_servers.u-ai-gateway]',
    `url = "${origin}/mcp"`,
    `http_headers = { Authorization = "Bearer ${token}" }`,
  ].join('\n')
}

/** 生成 Claude Code JSON 配置。 */
function buildClaudeConfig(options: ClientConfigOptions): string {
  const isSse = options.transport === 'SSE'
  return JSON.stringify(
    {
      mcpServers: {
        'u-ai-gateway': {
          type: isSse ? 'sse' : 'http',
          url: `${options.origin}/${isSse ? 'sse' : 'mcp'}`,
          headers: { Authorization: `Bearer ${options.token}` },
        },
      },
    },
    null,
    2,
  )
}
