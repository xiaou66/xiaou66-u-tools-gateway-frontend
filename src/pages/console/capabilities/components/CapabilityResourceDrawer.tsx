/**
 * 能力资源绑定抽屉。
 *
 * 第一阶段只启用 Skill 资源绑定，HTTP 工具和 MCP 工具保留页签以保持最终交互结构稳定。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { bindCapabilityResource, listCapabilityResources, unbindCapabilityResource } from '@/features/ai-config/api/capabilities'
import { listMcpTools, pageMcpServers } from '@/features/ai-config/api/mcpServers'
import { listInstalledSkills } from '@/features/ai-config/api/skillDrafts'
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiCapability, AiMcpServer, AiMcpTool, CapabilityResourceRelation, CommonStatus, InstalledSkill } from '@/features/ai-config/types'
import { Segmented } from '@/shared/components/common/segmented'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Input } from '@/shared/components/ui/input'
import { Separator } from '@/shared/components/ui/separator'
import { CapabilitySkillResourceCard } from './CapabilitySkillResourceCard'

const RESOURCE_TABS = ['SKILL', 'HTTP_TOOL', 'MCP_TOOL'] as const

const SELECTION_FILTERS = ['all', 'selected', 'unselected'] as const

type ActiveTab = (typeof RESOURCE_TABS)[number]

type SelectionFilter = (typeof SELECTION_FILTERS)[number]

const TAB_LABELS: Record<ActiveTab, string> = {
  SKILL: '技能',
  HTTP_TOOL: 'HTTP 工具',
  MCP_TOOL: 'MCP 工具',
}

const RESOURCE_TAB_OPTIONS = RESOURCE_TABS.map((tab) => ({
  label: TAB_LABELS[tab],
  value: tab,
}))

const SELECTION_LABELS: Record<SelectionFilter, string> = {
  all: '全部选择',
  selected: '已选',
  unselected: '未选',
}

/**
 * 能力资源抽屉属性。
 */
export type CapabilityResourceDrawerProps = {
  /** 当前要维护资源的能力。 */
  capability: AiCapability | null
  /** 抽屉开关回调。 */
  onOpenChange: (open: boolean) => void
}

/**
 * 渲染能力资源绑定抽屉。
 */
export function CapabilityResourceDrawer({ capability, onOpenChange }: CapabilityResourceDrawerProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('SKILL')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [selection, setSelection] = useState<SelectionFilter>('all')
  const [skills, setSkills] = useState<InstalledSkill[]>([])
  const [mcpServers, setMcpServers] = useState<AiMcpServer[]>([])
  const [mcpToolsByServer, setMcpToolsByServer] = useState<Record<number, AiMcpTool[]>>({})
  const [relations, setRelations] = useState<CapabilityResourceRelation[]>([])
  const [savingKey, setSavingKey] = useState('')
  const [error, setError] = useState('')

  const open = Boolean(capability)

  const skillRelationIds = useMemo(
    () => new Set(relations.filter((item) => item.resourceType === 'SKILL').map((item) => item.resourceId)),
    [relations],
  )

  const mcpServerRelationIds = useMemo(
    () => new Set(relations.filter((item) => item.resourceType === 'MCP_SERVER').map((item) => item.resourceId)),
    [relations],
  )

  const mcpToolRelationIds = useMemo(
    () => new Set(relations.filter((item) => item.resourceType === 'MCP_TOOL').map((item) => item.resourceId)),
    [relations],
  )

  const selectedCount = activeTab === 'MCP_TOOL'
    ? mcpServerRelationIds.size + mcpToolRelationIds.size
    : relations.filter((item) => item.resourceType === activeTab).length

  const visibleSkills = useMemo(
    () =>
      skills.filter((skill) => {
        const selected = skillRelationIds.has(skill.id)
        if (selection === 'selected') {
          return selected
        }
        if (selection === 'unselected') {
          return !selected
        }
        return true
      }),
    [selection, skillRelationIds, skills],
  )

  const visibleMcpServers = useMemo(
    () =>
      mcpServers.filter((server) => {
        const serverSelected = mcpServerRelationIds.has(server.id)
        const tools = mcpToolsByServer[server.id] || []
        const toolSelected = tools.some((tool) => mcpToolRelationIds.has(tool.id))
        const selected = serverSelected || toolSelected
        const matchedKeyword = !keyword || server.name.includes(keyword) || server.key.includes(keyword)
        const matchedStatus = status === undefined || server.status === status
        if (!matchedKeyword || !matchedStatus) {
          return false
        }
        if (selection === 'selected') {
          return selected
        }
        if (selection === 'unselected') {
          return !selected
        }
        return true
      }),
    [keyword, mcpServerRelationIds, mcpServers, mcpToolRelationIds, mcpToolsByServer, selection, status],
  )

  const loadData = useCallback(async () => {
    if (!capability) {
      return
    }
    setError('')
    try {
      const [skillPage, resourceRelations] = await Promise.all([
        listInstalledSkills(),
        listCapabilityResources(capability.id),
      ])
      const serverPage = await pageMcpServers({ pageNo: 1, pageSize: 100 })
      const toolPairs = await Promise.all(serverPage.list.map(async (server) => [server.id, await listMcpTools(server.id)] as const))
      setSkills(skillPage.filter((skill) => {
        const matchedKeyword = !keyword || skill.name.includes(keyword) || skill.skillKey.includes(keyword)
        const matchedStatus = status === undefined || skill.status === status
        return matchedKeyword && matchedStatus
      }))
      setMcpServers(serverPage.list)
      setMcpToolsByServer(Object.fromEntries(toolPairs))
      setRelations(resourceRelations)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载能力资源失败')
    }
  }, [capability, keyword, status])

  useEffect(() => {
    if (!open) {
      return
    }
    void loadData()
  }, [loadData, open])

  const toggleSkill = async (skill: InstalledSkill, checked: boolean) => {
    if (!capability) {
      return
    }
    const currentSavingKey = `SKILL:${skill.id}`
    const previous = relations
    setSavingKey(currentSavingKey)
    setError('')
    setRelations(nextRelations(skill, checked))
    try {
      if (checked) {
        await bindCapabilityResource({ capabilityId: capability.id, resourceType: 'SKILL', resourceId: skill.id })
      } else {
        await unbindCapabilityResource({ capabilityId: capability.id, resourceType: 'SKILL', resourceId: skill.id })
      }
      await loadData()
    } catch (err) {
      setRelations(previous)
      setError(err instanceof Error ? err.message : '保存资源绑定失败')
    } finally {
      setSavingKey('')
    }
  }

  const toggleMcpResource = async (resourceType: 'MCP_SERVER' | 'MCP_TOOL', resourceId: number, checked: boolean) => {
    if (!capability) {
      return
    }
    const currentSavingKey = `${resourceType}:${resourceId}`
    const previous = relations
    setSavingKey(currentSavingKey)
    setError('')
    setRelations(nextResourceRelations(resourceType, resourceId, checked))
    try {
      if (checked) {
        await bindCapabilityResource({ capabilityId: capability.id, resourceType, resourceId })
      } else {
        await unbindCapabilityResource({ capabilityId: capability.id, resourceType, resourceId })
      }
      await loadData()
    } catch (err) {
      setRelations(previous)
      setError(err instanceof Error ? err.message : '保存资源绑定失败')
    } finally {
      setSavingKey('')
    }
  }

  const nextRelations = (skill: InstalledSkill, checked: boolean) => {
    if (!checked) {
      return relations.filter((item) => !(item.resourceType === 'SKILL' && item.resourceId === skill.id))
    }
    if (skillRelationIds.has(skill.id)) {
      return relations
    }
    const nextRelation: CapabilityResourceRelation = {
      resourceType: 'SKILL',
      resourceId: skill.id,
      priority: relations.filter((item) => item.resourceType === 'SKILL').length,
      required: false,
    }
    return [
      ...relations,
      nextRelation,
    ]
  }

  const nextResourceRelations = (resourceType: 'MCP_SERVER' | 'MCP_TOOL', resourceId: number, checked: boolean) => {
    if (!checked) {
      return relations.filter((item) => !(item.resourceType === resourceType && item.resourceId === resourceId))
    }
    if (relations.some((item) => item.resourceType === resourceType && item.resourceId === resourceId)) {
      return relations
    }
    return [
      ...relations,
      {
        resourceType,
        resourceId,
        priority: relations.filter((item) => item.resourceType === resourceType).length,
        required: false,
      },
    ]
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-6xl">
        <DrawerHeader className="gap-4 px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <DrawerTitle className="truncate text-2xl">绑定资源{capability ? `：${capability.name}` : ''}</DrawerTitle>
              <DrawerDescription className="mt-2">
                勾选即保存，禁用资源允许绑定但运行时不会作为可用资源下发。
              </DrawerDescription>
            </div>
            <div className="mr-5 flex shrink-0 flex-wrap gap-2">
              <Badge variant="secondary">已选 {selectedCount}</Badge>
              <Badge variant="outline">候选 {activeTab === 'SKILL' ? visibleSkills.length : visibleMcpServers.length}</Badge>
            </div>
          </div>
        </DrawerHeader>
        <div className="mt-4 px-6">
          <div className="rounded-xl border bg-card/60">
            <div className="p-2">
              <Segmented
                value={activeTab}
                options={RESOURCE_TAB_OPTIONS}
                onChange={setActiveTab}
                ariaLabel="能力资源类型"
              />
            </div>
            <Separator />
            <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
              <Input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索名称或标识"
                className="lg:flex-1"
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <ResourceStatusSelect value={status} onChange={setStatus} />
                <ResourceOptionSelect
                  value={selection}
                  options={SELECTION_FILTERS}
                  getLabel={(value) => SELECTION_LABELS[value]}
                  onChange={(value) => value && setSelection(value)}
                />
                <Button variant="outline" onClick={() => void loadData()}>
                  搜索
                </Button>
              </div>
            </div>
          </div>
        </div>
        {error && <div className="mx-6 mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}
        <div className="mx-6 mb-6 mt-8 min-h-0 flex-1 overflow-y-auto rounded-xl border bg-background/60">
          {activeTab === 'SKILL' && (
            <>
              <div className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm">
                <span className="font-medium">技能资源</span>
                <span className="text-muted-foreground">已绑定 {skillRelationIds.size} 个，当前候选 {visibleSkills.length} 个</span>
              </div>
              {visibleSkills.length === 0 ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                  <div className="text-sm font-medium">暂无匹配技能</div>
                  <div className="max-w-sm text-sm text-muted-foreground">调整搜索关键词、状态或选择筛选后再试。</div>
                </div>
              ) : (
                <div className="grid gap-3 p-4 md:grid-cols-2">
                  {visibleSkills.map((skill) => (
                    <CapabilitySkillResourceCard
                      key={skill.id}
                      skill={skill}
                      checked={skillRelationIds.has(skill.id)}
                      loading={savingKey === `SKILL:${skill.id}`}
                      onCheckedChange={(checked) => void toggleSkill(skill, checked)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
          {activeTab === 'MCP_TOOL' && (
            <>
              <div className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm">
                <span className="font-medium">MCP Server / Tool</span>
                <span className="text-muted-foreground">已绑定 {selectedCount} 项，当前候选 {visibleMcpServers.length} 个 Server</span>
              </div>
              {visibleMcpServers.length === 0 ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                  <div className="text-sm font-medium">暂无匹配 MCP Server</div>
                  <div className="max-w-sm text-sm text-muted-foreground">同步外部 MCP Server 工具后可在此绑定。</div>
                </div>
              ) : (
                <div className="grid gap-4 p-4">
                  {visibleMcpServers.map((server) => {
                    const serverChecked = mcpServerRelationIds.has(server.id)
                    const tools = mcpToolsByServer[server.id] || []
                    return (
                      <div key={server.id} className="rounded-lg border bg-card p-4">
                        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                          <label className="flex min-w-0 items-start gap-3">
                            <Checkbox
                              checked={serverChecked}
                              disabled={savingKey === `MCP_SERVER:${server.id}`}
                              onCheckedChange={(checked) => void toggleMcpResource('MCP_SERVER', server.id, Boolean(checked))}
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium">{server.name}</span>
                              <span className="block truncate text-xs text-muted-foreground">{server.key}</span>
                            </span>
                          </label>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusBadge status={server.status} />
                            <Badge variant="outline">{server.transport}</Badge>
                          </div>
                        </div>
                        <div className="mt-4 grid gap-2 md:grid-cols-2">
                          {tools.map((tool) => {
                            const checked = serverChecked || mcpToolRelationIds.has(tool.id)
                            return (
                              <label key={tool.id} className="flex items-start gap-3 rounded-md border bg-background p-3">
                                <Checkbox
                                  checked={checked}
                                  disabled={serverChecked || savingKey === `MCP_TOOL:${tool.id}`}
                                  onCheckedChange={(nextChecked) => void toggleMcpResource('MCP_TOOL', tool.id, Boolean(nextChecked))}
                                />
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-medium">{tool.exposedName}</span>
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {serverChecked ? '已通过 Server 授权' : tool.name}
                                  </span>
                                </span>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
          {activeTab === 'HTTP_TOOL' && (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-2 px-4 py-10 text-center">
              <div className="text-sm font-medium">{TAB_LABELS[activeTab]} 后续阶段启用</div>
              <div className="max-w-sm text-sm text-muted-foreground">当前版本先完成 Skill 和 MCP 工具组合，HTTP 工具沿用同一选择结构扩展。</div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
