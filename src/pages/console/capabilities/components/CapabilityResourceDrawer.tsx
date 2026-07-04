/**
 * 能力资源绑定抽屉。
 *
 * 第一阶段只启用 Skill 资源绑定，HTTP 工具和 MCP 工具保留页签以保持最终交互结构稳定。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { bindCapabilityResource, listCapabilityResources, unbindCapabilityResource } from '@/features/ai-config/api/capabilities'
import { listInstalledSkills } from '@/features/ai-config/api/skillDrafts'
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { AiCapability, CapabilityResourceRelation, CommonStatus, InstalledSkill } from '@/features/ai-config/types'
import { Segmented } from '@/shared/components/common/segmented'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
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
  const [relations, setRelations] = useState<CapabilityResourceRelation[]>([])
  const [savingKey, setSavingKey] = useState('')
  const [error, setError] = useState('')

  const open = Boolean(capability)

  const skillRelationIds = useMemo(
    () => new Set(relations.filter((item) => item.resourceType === 'SKILL').map((item) => item.resourceId)),
    [relations],
  )

  const selectedCount = relations.filter((item) => item.resourceType === activeTab).length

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
      setSkills(skillPage.filter((skill) => {
        const matchedKeyword = !keyword || skill.name.includes(keyword) || skill.skillKey.includes(keyword)
        const matchedStatus = status === undefined || skill.status === status
        return matchedKeyword && matchedStatus
      }))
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
              <Badge variant="outline">候选 {activeTab === 'SKILL' ? visibleSkills.length : 0}</Badge>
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
          {activeTab !== 'SKILL' && (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-2 px-4 py-10 text-center">
              <div className="text-sm font-medium">{TAB_LABELS[activeTab]} 后续阶段启用</div>
              <div className="max-w-sm text-sm text-muted-foreground">当前版本先完成 Skill 组合，HTTP 工具和 MCP 工具沿用同一选择结构扩展。</div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
