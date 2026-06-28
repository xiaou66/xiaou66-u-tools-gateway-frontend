/**
 * 能力资源绑定抽屉。
 *
 * 第一阶段只启用 Skill 资源绑定，HTTP 工具和 MCP 工具保留页签以保持最终交互结构稳定。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { bindCapabilityResource, listCapabilityResources, unbindCapabilityResource } from '@/features/ai-config/api/capabilities'
import { pageSkills } from '@/features/ai-config/api/skills'
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceStatusSelect } from '@/features/ai-config/components/ResourceStatusSelect'
import type { AiCapability, AiSkill, CapabilityResourceRelation, CommonStatus } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Input } from '@/shared/components/ui/input'
import { CapabilitySkillResourceCard } from './CapabilitySkillResourceCard'

const PAGE_SIZE = 100

const RESOURCE_TABS = ['SKILL', 'HTTP_TOOL', 'MCP_TOOL'] as const

const SELECTION_FILTERS = ['all', 'selected', 'unselected'] as const

type ActiveTab = (typeof RESOURCE_TABS)[number]

type SelectionFilter = (typeof SELECTION_FILTERS)[number]

const TAB_LABELS: Record<ActiveTab, string> = {
  SKILL: '技能',
  HTTP_TOOL: 'HTTP 工具',
  MCP_TOOL: 'MCP 工具',
}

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
  const [skills, setSkills] = useState<AiSkill[]>([])
  const [relations, setRelations] = useState<CapabilityResourceRelation[]>([])
  const [savingKey, setSavingKey] = useState('')
  const [error, setError] = useState('')

  const open = Boolean(capability)

  const skillRelationIds = useMemo(
    () => new Set(relations.filter((item) => item.resourceType === 'SKILL').map((item) => item.resourceId)),
    [relations],
  )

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
        pageSkills({ pageNo: 1, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }),
        listCapabilityResources(capability.id),
      ])
      setSkills(skillPage.list)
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

  const toggleSkill = async (skill: AiSkill, checked: boolean) => {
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

  const nextRelations = (skill: AiSkill, checked: boolean) => {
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
      <DrawerContent className="max-h-[88vh]">
        <DrawerHeader>
          <DrawerTitle>绑定资源{capability ? `：${capability.name}` : ''}</DrawerTitle>
          <DrawerDescription>勾选即保存，禁用资源允许绑定但运行时不会作为可用资源下发。</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-wrap gap-2 border-b border-border px-4 pb-3">
          {RESOURCE_TABS.map((tab) => (
            <Button key={tab} variant={activeTab === tab ? 'default' : 'outline'} size="sm" onClick={() => setActiveTab(tab)}>
              {TAB_LABELS[tab]}
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 md:flex-row md:items-center">
          <Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索名称或标识" />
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
        {error && <div className="border-b border-border px-4 py-2 text-sm text-destructive">{error}</div>}
        <div className="min-h-[360px] overflow-y-auto">
          {activeTab === 'SKILL' && (
            <>
              <div className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
                技能已绑定 {skillRelationIds.size} 个，当前候选 {visibleSkills.length} 个。
              </div>
              {visibleSkills.length === 0 ? (
                <div className="px-4 py-10 text-sm text-muted-foreground">暂无匹配技能。</div>
              ) : (
                visibleSkills.map((skill) => (
                  <CapabilitySkillResourceCard
                    key={skill.id}
                    skill={skill}
                    checked={skillRelationIds.has(skill.id)}
                    loading={savingKey === `SKILL:${skill.id}`}
                    onCheckedChange={(checked) => void toggleSkill(skill, checked)}
                  />
                ))
              )}
            </>
          )}
          {activeTab !== 'SKILL' && (
            <div className="px-4 py-10 text-sm text-muted-foreground">该资源类型将在后续阶段启用。</div>
          )}
        </div>
        <DrawerFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
