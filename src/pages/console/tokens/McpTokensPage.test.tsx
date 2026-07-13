/**
 * 无角色用户 MCP Token 自助页测试。
 *
 * 该文件只替换自有 Token API；任何额外 `fetch` 都代表页面越界调用后台管理
 * 接口，并会让测试失败。
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMcpToken,
  deleteMcpToken,
  disableMcpToken,
  listMcpTokenCreateOptions,
  listMcpTokens,
} from '@/features/ai-config/api/mcpTokens'
import { McpTokensPage } from './McpTokensPage'

vi.mock('@/features/ai-config/api/mcpTokens', () => ({
  createMcpToken: vi.fn(),
  deleteMcpToken: vi.fn(),
  disableMcpToken: vi.fn(),
  listMcpTokenCreateOptions: vi.fn(),
  listMcpTokens: vi.fn(),
}))

const mockedCreateMcpToken = vi.mocked(createMcpToken)
const mockedDeleteMcpToken = vi.mocked(deleteMcpToken)
const mockedDisableMcpToken = vi.mocked(disableMcpToken)
const mockedListCreateOptions = vi.mocked(listMcpTokenCreateOptions)
const mockedListTokens = vi.mocked(listMcpTokens)

/** 后端只暴露创建 Token 所需的最小项目与内嵌场景字段。 */
const createOptions = [
  {
    id: 11,
    key: 'project-a',
    name: '项目甲',
    displayName: '项目甲展示名',
    scenarios: [
      { id: 101, key: 'scenario-a', name: '场景甲' },
    ],
  },
  {
    id: 22,
    key: 'project-b',
    name: '项目乙',
    displayName: '项目乙展示名',
    scenarios: [
      { id: 202, key: 'scenario-b', name: '场景乙' },
    ],
  },
]

describe('McpTokensPage 无角色自助访问', () => {
  beforeEach(() => {
    mockedCreateMcpToken.mockReset()
    mockedDeleteMcpToken.mockResolvedValue(true)
    mockedDisableMcpToken.mockResolvedValue(true)
    mockedListTokens.mockResolvedValue([])
    mockedListCreateOptions.mockResolvedValue(createOptions)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('不允许请求后台管理接口')))
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  /** 无角色用户只依赖自有接口即可加载并打开创建流程。 */
  it('不请求后台项目或场景接口', async () => {
    const user = userEvent.setup()
    render(<McpTokensPage />)

    expect(await screen.findByText('暂无 MCP Token。')).toBeInTheDocument()
    await waitFor(() => expect(mockedListCreateOptions).toHaveBeenCalledOnce())
    expect(fetch).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: '创建 Token' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('创建 MCP Token')
    expect(screen.getAllByRole('combobox')).toHaveLength(2)
  })

  /** 场景选择严格来自当前项目内嵌集合，切换项目会清除旧场景范围。 */
  it('项目变化时只展示对应项目场景', async () => {
    const user = userEvent.setup()
    render(<McpTokensPage />)
    await waitFor(() => expect(mockedListCreateOptions).toHaveBeenCalledOnce())
    await user.click(screen.getByRole('button', { name: '创建 Token' }))

    const [projectSelect] = screen.getAllByRole('combobox')
    await user.click(projectSelect)
    await user.click(await screen.findByRole('option', { name: '项目甲展示名' }))
    const [, scenarioSelect] = screen.getAllByRole('combobox')
    await user.click(scenarioSelect)
    expect(await screen.findByRole('option', { name: '场景甲' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '场景乙' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: '场景甲' }))

    await user.click(projectSelect)
    await user.click(await screen.findByRole('option', { name: '项目乙展示名' }))
    expect(scenarioSelect).toHaveTextContent('使用项目默认场景')
    await user.click(scenarioSelect)

    expect(await screen.findByRole('option', { name: '场景乙' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '场景甲' })).not.toBeInTheDocument()
  })
})
