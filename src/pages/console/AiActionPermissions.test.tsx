/**
 * 现有 AI 配置页逐动作权限测试。
 *
 * 该文件用单一权限身份渲染真实页面，锁定每个写入口只依赖自己的权限码；
 * 查询、查看工具等基础读操作不随写权限消失。
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/features/auth/useAuth'
import { PERMISSIONS } from '@/features/auth/permissions'
import { pageProjects } from '@/features/ai-config/api/projects'
import { pageScenarios } from '@/features/ai-config/api/scenarios'
import { pageCapabilities } from '@/features/ai-config/api/capabilities'
import { pageMcpServers } from '@/features/ai-config/api/mcpServers'
import { createSkillDraft, listInstalledSkills, publishSkillDraft } from '@/features/ai-config/api/skillDrafts'
import { listSkillSourceEntries, listSkillSources } from '@/features/ai-config/api/skillSources'
import { ExpectedErrorBoundary } from '@/test/ExpectedErrorBoundary'
import { ProjectsPage } from './projects/ProjectsPage'
import { ScenariosPage } from './scenarios/ScenariosPage'
import { CapabilitiesPage } from './capabilities/CapabilitiesPage'
import { McpServersPage } from './mcp/McpServersPage'
import { SkillsPage } from './skills/SkillsPage'

const skillDraftApiMocks = vi.hoisted(() => ({
  /** publish-only 管理端点 mock。 */
  publishActiveSkillDraft: vi.fn(),
}))

const toastMocks = vi.hoisted(() => ({
  /** 错误反馈 mock。 */
  error: vi.fn(),
  /** 信息反馈 mock。 */
  info: vi.fn(),
  /** 成功反馈 mock。 */
  success: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/features/ai-config/api/projects', () => ({
  createProject: vi.fn(),
  pageProjects: vi.fn(),
  updateProject: vi.fn(),
  updateProjectStatus: vi.fn(),
}))
vi.mock('@/features/ai-config/api/scenarios', () => ({
  createScenario: vi.fn(),
  pageScenarios: vi.fn(),
  updateScenario: vi.fn(),
  updateScenarioStatus: vi.fn(),
}))
vi.mock('@/features/ai-config/api/capabilities', () => ({
  createCapability: vi.fn(),
  pageCapabilities: vi.fn(),
  updateCapability: vi.fn(),
  updateCapabilityStatus: vi.fn(),
}))
vi.mock('@/features/ai-config/api/mcpServers', () => ({
  createMcpServer: vi.fn(),
  deleteMcpServer: vi.fn(),
  getMcpServerDeleteImpact: vi.fn(),
  listMcpTools: vi.fn(),
  pageMcpServers: vi.fn(),
  syncMcpServerTools: vi.fn(),
  updateMcpServer: vi.fn(),
  updateMcpServerStatus: vi.fn(),
}))
vi.mock('@/features/ai-config/api/skillDrafts', () => ({
  createSkillDraft: vi.fn(),
  listInstalledSkills: vi.fn(),
  publishActiveSkillDraft: skillDraftApiMocks.publishActiveSkillDraft,
  publishSkillDraft: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: toastMocks }))
vi.mock('@/features/ai-config/api/skillSources', () => ({
  applySkillSourceUpdate: vi.fn(),
  checkSkillSourceUpdate: vi.fn(),
  importGithubSkillSource: vi.fn(),
  listSkillSourceEntries: vi.fn(),
  listSkillSources: vi.fn(),
  rollbackSkillSource: vi.fn(),
}))

const mockedUseAuth = vi.mocked(useAuth)
let permissions: string[]

/** 让认证上下文只识别当前用例显式授予的权限。 */
function usePermissions(codes: string[]) {
  permissions = codes
  mockedUseAuth.mockReturnValue({
    hasPermission: (code: string) => permissions.includes(code),
  } as unknown as ReturnType<typeof useAuth>)
}

/** 断言页面只展示期望写动作，基础操作不参与比较。 */
function expectOnlyAction(expected: string, allActions: string[]) {
  expect(screen.getByRole('button', { name: expected })).toBeInTheDocument()
  allActions.filter((action) => action !== expected).forEach((action) => {
    expect(screen.queryByRole('button', { name: action })).not.toBeInTheDocument()
  })
}

describe('AI 配置页逐动作权限', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    permissions = []
    vi.stubGlobal('ResizeObserver', class {
      /** 测试环境不需要监听布局尺寸。 */
      observe() {}
      /** 测试环境不需要移除单个监听。 */
      unobserve() {}
      /** 测试环境不需要维护监听资源。 */
      disconnect() {}
    })
    Element.prototype.scrollIntoView = vi.fn()
    vi.mocked(pageProjects).mockResolvedValue({
      list: [{ id: 1, key: 'gateway', name: 'Gateway', status: 1, tagNames: [], techStackNames: [] }],
      total: 1,
    })
    vi.mocked(pageScenarios).mockResolvedValue({
      list: [{ id: 2, key: 'debug', name: '调试', status: 1, tagNames: [], techStackNames: [] }],
      total: 1,
    })
    vi.mocked(pageCapabilities).mockResolvedValue({
      list: [{ id: 3, key: 'search', name: '检索', riskLevel: 'low', status: 1, tagNames: [], techStackNames: [] }],
      total: 1,
    })
    vi.mocked(pageMcpServers).mockResolvedValue({
      list: [{ id: 4, key: 'context7', name: 'Context7', transport: 'STREAMABLE_HTTP', credentialConfigured: false, riskLevel: 'low', status: 1 }],
      total: 1,
    })
    vi.mocked(listSkillSources).mockResolvedValue([{
      id: 5,
      sourceKey: 'official',
      name: 'Official',
      sourceType: 'GITHUB',
      repoUrl: 'https://github.com/example/skills',
      scanStatus: 'UPDATE_AVAILABLE',
    }])
    vi.mocked(listSkillSourceEntries).mockResolvedValue([])
    vi.mocked(listInstalledSkills).mockResolvedValue([{
      id: 6,
      skillKey: 'review',
      name: 'Review',
      originType: 'SYNCED',
      snapshotId: 2,
      previousSnapshotId: 1,
      status: 1,
    }])
    vi.mocked(createSkillDraft).mockResolvedValue(77)
    vi.mocked(publishSkillDraft).mockResolvedValue(3)
    skillDraftApiMocks.publishActiveSkillDraft.mockResolvedValue(3)
  })

  it.each([
    [PERMISSIONS.AI_PROJECT_CREATE, '创建项目'],
    [PERMISSIONS.AI_PROJECT_UPDATE, '编辑'],
    [PERMISSIONS.AI_PROJECT_ASSIGN_SCENARIO, '绑定场景'],
    [PERMISSIONS.AI_PROJECT_UPDATE_STATUS, '禁用'],
  ])('项目页的 %s 只开放 %s', async (permission, action) => {
    usePermissions([permission])
    render(<ProjectsPage />)
    await screen.findByText('gateway')

    expectOnlyAction(action, ['创建项目', '编辑', '绑定场景', '禁用'])
  })

  it.each([
    [PERMISSIONS.AI_SCENARIO_CREATE, '创建场景'],
    [PERMISSIONS.AI_SCENARIO_UPDATE, '编辑'],
    [PERMISSIONS.AI_SCENARIO_ASSIGN_CAPABILITY, '绑定能力'],
    [PERMISSIONS.AI_SCENARIO_UPDATE_STATUS, '禁用'],
  ])('场景页的 %s 只开放 %s', async (permission, action) => {
    usePermissions([permission])
    render(<ScenariosPage />)
    await screen.findByText('debug')

    expectOnlyAction(action, ['创建场景', '编辑', '绑定能力', '禁用'])
  })

  it.each([
    [PERMISSIONS.AI_CAPABILITY_CREATE, '创建能力'],
    [PERMISSIONS.AI_CAPABILITY_UPDATE, '编辑'],
    [PERMISSIONS.AI_CAPABILITY_ASSIGN_RESOURCE, '绑定资源'],
    [PERMISSIONS.AI_CAPABILITY_UPDATE_STATUS, '禁用'],
  ])('能力页的 %s 只开放 %s', async (permission, action) => {
    usePermissions([permission])
    render(<CapabilitiesPage />)
    await screen.findByText('search')

    expectOnlyAction(action, ['创建能力', '编辑', '绑定资源', '禁用'])
  })

  it.each([
    [PERMISSIONS.AI_MCP_SERVER_CREATE, '创建 Server'],
    [PERMISSIONS.AI_MCP_SERVER_UPDATE, '编辑'],
    [PERMISSIONS.AI_MCP_SERVER_SYNC, '同步'],
    [PERMISSIONS.AI_MCP_SERVER_UPDATE_STATUS, '禁用'],
    [PERMISSIONS.AI_MCP_SERVER_DELETE, '删除'],
  ])('MCP Server 页的 %s 只开放 %s', async (permission, action) => {
    usePermissions([permission])
    render(<McpServersPage />)
    await screen.findByText('context7')

    expectOnlyAction(action, ['创建 Server', '编辑', '同步', '禁用', '删除'])
    expect(screen.getByRole('button', { name: '工具' })).toBeInTheDocument()
  })

  /** 无写权限时危险入口必须消失，读取 Skill 条目仍可用。 */
  it('Skill 页隐藏无权来源动作并保留查看条目', async () => {
    usePermissions([])
    render(<SkillsPage />)
    await screen.findByText('official')

    expect(screen.queryByRole('button', { name: '导入 Skill Source' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '检查更新' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '有更新' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '查看条目' })).toBeInTheDocument()
  })

  it.each([
    [PERMISSIONS.AI_SKILL_IMPORT, '导入 Skill Source'],
    [PERMISSIONS.AI_SKILL_CHECK_UPDATE, '检查更新'],
    [PERMISSIONS.AI_SKILL_APPLY_UPDATE, '有更新'],
  ])('Skill 来源权限 %s 只开放 %s', async (permission, action) => {
    usePermissions([permission])
    render(<SkillsPage />)
    await screen.findByText('official')

    expectOnlyAction(action, ['导入 Skill Source', '检查更新', '有更新'])
  })

  it.each([
    [PERMISSIONS.AI_SKILL_EDIT, '编辑目录'],
    [PERMISSIONS.AI_SKILL_ROLLBACK, '回退'],
  ])('运行态 Skill 权限 %s 只开放 %s', async (permission, action) => {
    usePermissions([permission])
    render(<SkillsPage />)
    await userEvent.setup().click(await screen.findByRole('radio', { name: '运行态 Skills' }))
    await waitFor(() => expect(listInstalledSkills).toHaveBeenCalled())

    expectOnlyAction(action, ['编辑目录', '回退', '发布草稿'])
  })

  /** 发布权限只为 CUSTOM Skill 开放，并直接发布已有活跃草稿后刷新列表。 */
  it('仅发布权限可确认发布 CUSTOM Skill 草稿', async () => {
    usePermissions([PERMISSIONS.AI_SKILL_PUBLISH])
    vi.mocked(listInstalledSkills).mockResolvedValue([
      { id: 6, skillKey: 'synced', name: '同步 Skill', originType: 'SYNCED', snapshotId: 2, status: 1 },
      { id: 7, skillKey: 'custom', name: '自建 Skill', originType: 'CUSTOM', snapshotId: 4, status: 1 },
    ])
    const actor = userEvent.setup()
    render(<SkillsPage />)
    await actor.click(await screen.findByRole('radio', { name: '运行态 Skills' }))
    const customRow = await screen.findByRole('row', { name: /自建 Skill/ })
    const syncedRow = screen.getByRole('row', { name: /同步 Skill/ })

    expect(within(customRow).getByRole('button', { name: '发布草稿' })).toBeInTheDocument()
    expect(within(syncedRow).queryByRole('button', { name: '发布草稿' })).not.toBeInTheDocument()
    await actor.click(within(customRow).getByRole('button', { name: '发布草稿' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent('发布会切换当前运行态快照')
    await actor.click(within(dialog).getByRole('button', { name: '确认发布' }))

    await waitFor(() => expect(skillDraftApiMocks.publishActiveSkillDraft).toHaveBeenCalledWith(7))
    expect(createSkillDraft).not.toHaveBeenCalled()
    expect(publishSkillDraft).not.toHaveBeenCalled()
    await waitFor(() => expect(listInstalledSkills).toHaveBeenCalledTimes(2))
  })

  /** 服务端 Error 消息必须保留，不能替换为通用发布失败文案。 */
  it('发布活跃草稿的 Error 消息进入 toast', async () => {
    usePermissions([PERMISSIONS.AI_SKILL_PUBLISH])
    vi.mocked(listInstalledSkills).mockResolvedValue([
      { id: 7, skillKey: 'custom', name: '自建 Skill', originType: 'CUSTOM', snapshotId: 4, status: 1 },
    ])
    skillDraftApiMocks.publishActiveSkillDraft.mockRejectedValueOnce(new Error('当前没有可发布草稿'))
    const actor = userEvent.setup()
    render(<SkillsPage />)

    await actor.click(await screen.findByRole('radio', { name: '运行态 Skills' }))
    await actor.click(await screen.findByRole('button', { name: '发布草稿' }))
    await actor.click(screen.getByRole('button', { name: '确认发布' }))

    await waitFor(() => expect(toastMocks.error).toHaveBeenCalledWith('当前没有可发布草稿'))
  })

  /** 非 Error 拒绝必须进入 React ErrorBoundary，不能形成 fallback toast。 */
  it('发布活跃草稿的非 Error 异常抛出固定 TypeError', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    usePermissions([PERMISSIONS.AI_SKILL_PUBLISH])
    vi.mocked(listInstalledSkills).mockResolvedValue([
      { id: 7, skillKey: 'custom', name: '自建 Skill', originType: 'CUSTOM', snapshotId: 4, status: 1 },
    ])
    skillDraftApiMocks.publishActiveSkillDraft.mockRejectedValueOnce('invalid rejection')
    const actor = userEvent.setup()
    render(<ExpectedErrorBoundary><SkillsPage /></ExpectedErrorBoundary>)

    await actor.click(await screen.findByRole('radio', { name: '运行态 Skills' }))
    await actor.click(await screen.findByRole('button', { name: '发布草稿' }))
    await actor.click(screen.getByRole('button', { name: '确认发布' }))

    expect(await screen.findByText('TypeError:Skill 发布 API 边界收到非 Error 异常')).toBeInTheDocument()
    expect(toastMocks.error).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  /** 编辑和回滚权限不得隐式获得 CUSTOM 发布能力。 */
  it.each([PERMISSIONS.AI_SKILL_EDIT, PERMISSIONS.AI_SKILL_ROLLBACK])(
    '运行态权限 %s 不显示发布入口',
    async (permission) => {
      usePermissions([permission])
      vi.mocked(listInstalledSkills).mockResolvedValue([
        { id: 7, skillKey: 'custom', name: '自建 Skill', originType: 'CUSTOM', snapshotId: 4, previousSnapshotId: 3, status: 1 },
      ])
      render(<SkillsPage />)
      await userEvent.setup().click(await screen.findByRole('radio', { name: '运行态 Skills' }))
      await screen.findByText('自建 Skill')

      expect(screen.queryByRole('button', { name: '发布草稿' })).not.toBeInTheDocument()
    },
  )
})
