/**
 * 场景能力关系选择抽屉。
 *
 * 该组件维护场景已绑定能力集合和 priority 变更，保存时提交新增、移除和排序
 * 调整差异，避免用户在多个单项弹窗之间反复输入 ID。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { pageCapabilities } from '@/features/ai-config/api/capabilities'
import { listScenarioCapabilityRelations, syncScenarioCapabilities } from '@/features/ai-config/api/relations'
import { RelationSelectionDrawer } from '@/features/ai-config/components/RelationSelectionDrawer'
import type { SelectionFilter } from '@/features/ai-config/components/RelationSelectionToolbar'
import type { AiCapability, AiScenario, CommonStatus } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { ScenarioCapabilityOptionCard } from './ScenarioCapabilityOptionCard'

const PAGE_SIZE = 100
const DEFAULT_PRIORITY = 0

/**
 * 场景能力选择抽屉属性。
 */
export type ScenarioCapabilitySelectionDrawerProps = {
  /**
   * 当前场景。为空时抽屉关闭。
   */
  scenario: AiScenario | null
  /**
   * 抽屉开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 保存成功后的刷新回调。
   */
  onSaved: () => Promise<void>
}

/**
 * 渲染场景能力选择抽屉。
 */
export function ScenarioCapabilitySelectionDrawer({ scenario, onOpenChange, onSaved }: ScenarioCapabilitySelectionDrawerProps) {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [selectionFilter, setSelectionFilter] = useState<SelectionFilter>('all')
  const [data, setData] = useState<PageResult<AiCapability>>({ list: [], total: 0 })
  const [initialSelectedIds, setInitialSelectedIds] = useState<Set<number>>(new Set())
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [initialPriorities, setInitialPriorities] = useState<Map<number, number>>(new Map())
  const [priorities, setPriorities] = useState<Map<number, number>>(new Map())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (!scenario) {
      return
    }
    setLoading(true)
    setError('')
    try {
      const [nextData, rels] = await Promise.all([
        pageCapabilities({ pageNo: 1, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }),
        listScenarioCapabilityRelations(scenario.id),
      ])
      const nextSelectedIds = new Set(rels.map((rel) => rel.capabilityId))
      const nextPriorities = new Map(rels.map((rel) => [rel.capabilityId, rel.priority || DEFAULT_PRIORITY]))
      setData(nextData)
      setInitialSelectedIds(nextSelectedIds)
      setSelectedIds(new Set(nextSelectedIds))
      setInitialPriorities(nextPriorities)
      setPriorities(new Map(nextPriorities))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载场景能力关系失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, scenario, status])

  useEffect(() => {
    if (scenario) {
      void loadData()
    }
  }, [loadData, scenario])

  const visibleItems = useMemo(
    () =>
      data.list.filter((capability) => {
        if (selectionFilter === 'checked') {
          return selectedIds.has(capability.id)
        }
        if (selectionFilter === 'unchecked') {
          return !selectedIds.has(capability.id)
        }
        return true
      }),
    [data.list, selectedIds, selectionFilter],
  )

  const addCapabilities = useMemo(
    () =>
      [...selectedIds]
        .filter((id) => !initialSelectedIds.has(id))
        .map((capabilityId) => ({ capabilityId, priority: priorities.get(capabilityId) ?? DEFAULT_PRIORITY })),
    [initialSelectedIds, priorities, selectedIds],
  )
  const removeCapabilityIds = useMemo(
    () => [...initialSelectedIds].filter((id) => !selectedIds.has(id)),
    [initialSelectedIds, selectedIds],
  )
  const updatePriorities = useMemo(
    () =>
      [...selectedIds]
        .filter((id) => initialSelectedIds.has(id))
        .filter((id) => (priorities.get(id) ?? DEFAULT_PRIORITY) !== (initialPriorities.get(id) ?? DEFAULT_PRIORITY))
        .map((capabilityId) => ({ capabilityId, priority: priorities.get(capabilityId) ?? DEFAULT_PRIORITY })),
    [initialPriorities, initialSelectedIds, priorities, selectedIds],
  )

  const setChecked = (capabilityId: number, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(capabilityId)
      } else {
        next.delete(capabilityId)
      }
      return next
    })
    setPriorities((current) => {
      const next = new Map(current)
      if (checked && !next.has(capabilityId)) {
        next.set(capabilityId, DEFAULT_PRIORITY)
      }
      return next
    })
  }

  const save = async () => {
    if (!scenario) {
      return
    }
    setSaving(true)
    setError('')
    try {
      await syncScenarioCapabilities({ scenarioId: scenario.id, addCapabilities, removeCapabilityIds, updatePriorities })
      onOpenChange(false)
      await onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存场景能力关系失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <RelationSelectionDrawer
      open={Boolean(scenario)}
      title={scenario ? `绑定能力：${scenario.name}` : '绑定能力'}
      description="在完整能力候选池中维护当前场景默认推荐能力，保存时只提交关系差异。"
      keyword={keyword}
      status={status}
      selectionFilter={selectionFilter}
      items={visibleItems}
      loading={loading}
      saving={saving}
      error={error}
      addCount={addCapabilities.length}
      removeCount={removeCapabilityIds.length}
      priorityUpdateCount={updatePriorities.length}
      hasChanges={addCapabilities.length > 0 || removeCapabilityIds.length > 0 || updatePriorities.length > 0}
      onOpenChange={onOpenChange}
      onKeywordChange={setKeyword}
      onStatusChange={setStatus}
      onSelectionFilterChange={setSelectionFilter}
      onSearch={loadData}
      onRetry={loadData}
      onSave={save}
      renderItem={(capability) => (
        <ScenarioCapabilityOptionCard
          key={capability.id}
          capability={capability}
          checked={selectedIds.has(capability.id)}
          priority={priorities.get(capability.id) ?? DEFAULT_PRIORITY}
          onCheckedChange={(checked) => setChecked(capability.id, checked)}
          onPriorityChange={(priority) => setPriorities((current) => new Map(current).set(capability.id, priority))}
        />
      )}
    />
  )
}
