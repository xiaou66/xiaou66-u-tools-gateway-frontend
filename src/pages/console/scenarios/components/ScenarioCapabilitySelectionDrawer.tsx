/**
 * 场景能力关系选择抽屉。
 *
 * 该组件维护场景已绑定能力集合，并在勾选、取消勾选或修改 priority 时实时保存，
 * 避免管理员关闭抽屉前忘记提交关系变化。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { pageCapabilities } from '@/features/ai-config/api/capabilities'
import {
  bindScenarioCapability,
  listScenarioCapabilityRelations,
  unbindScenarioCapability,
  updateScenarioCapabilityPriority,
} from '@/features/ai-config/api/relations'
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
   * 保存成功后的刷新回调。实时保存成功后用于同步页面级数据。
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
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [priorities, setPriorities] = useState<Map<number, number>>(new Map())
  const [loading, setLoading] = useState(false)
  const [savingKey, setSavingKey] = useState('')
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
      setSelectedIds(new Set(nextSelectedIds))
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

  /**
   * 捕获当前关系快照，用于实时保存失败后只回滚本次操作。
   */
  const snapshotRelations = () => ({
    selectedIds: new Set(selectedIds),
    priorities: new Map(priorities),
  })

  /**
   * 恢复指定关系快照。
   */
  const restoreRelations = (snapshot: ReturnType<typeof snapshotRelations>) => {
    setSelectedIds(snapshot.selectedIds)
    setPriorities(snapshot.priorities)
  }

  /**
   * 实时保存能力勾选状态。
   */
  const toggleCapability = async (capabilityId: number, checked: boolean) => {
    if (!scenario || savingKey) {
      return
    }
    const snapshot = snapshotRelations()
    setSavingKey(`${checked ? 'bind' : 'unbind'}:${capabilityId}`)
    setError('')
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
    try {
      if (checked) {
        await bindScenarioCapability({
          scenarioId: scenario.id,
          capabilityId,
          priority: priorities.get(capabilityId) ?? DEFAULT_PRIORITY,
        })
      } else {
        await unbindScenarioCapability({ scenarioId: scenario.id, capabilityId })
      }
      await loadData()
      await onSaved()
    } catch (err) {
      restoreRelations(snapshot)
      setError(err instanceof Error ? err.message : '保存场景能力关系失败')
    } finally {
      setSavingKey('')
    }
  }

  /**
   * 实时保存场景能力 priority。
   */
  const savePriority = async (capabilityId: number, priority: number) => {
    if (!scenario || !selectedIds.has(capabilityId) || savingKey) {
      return
    }
    const nextPriority = Number.isNaN(priority) ? DEFAULT_PRIORITY : priority
    const snapshot = snapshotRelations()
    setSavingKey(`priority:${capabilityId}`)
    setError('')
    setPriorities((current) => new Map(current).set(capabilityId, nextPriority))
    try {
      await updateScenarioCapabilityPriority({ scenarioId: scenario.id, capabilityId, priority: nextPriority })
      await loadData()
      await onSaved()
    } catch (err) {
      restoreRelations(snapshot)
      setError(err instanceof Error ? err.message : '保存场景能力优先级失败')
    } finally {
      setSavingKey('')
    }
  }

  return (
    <RelationSelectionDrawer
      open={Boolean(scenario)}
      title={scenario ? `绑定能力：${scenario.name}` : '绑定能力'}
      description="在完整能力候选池中维护当前场景默认推荐能力，勾选、取消或修改优先级即保存。"
      keyword={keyword}
      status={status}
      selectionFilter={selectionFilter}
      items={visibleItems}
      loading={loading}
      saveMode="realtime"
      error={error}
      onOpenChange={onOpenChange}
      onKeywordChange={setKeyword}
      onStatusChange={setStatus}
      onSelectionFilterChange={setSelectionFilter}
      onSearch={loadData}
      onRetry={loadData}
      renderItem={(capability) => (
        <ScenarioCapabilityOptionCard
          key={capability.id}
          capability={capability}
          checked={selectedIds.has(capability.id)}
          priority={priorities.get(capability.id) ?? DEFAULT_PRIORITY}
          loading={savingKey.endsWith(`:${capability.id}`)}
          onCheckedChange={(checked) => void toggleCapability(capability.id, checked)}
          onPriorityChange={(priority) => void savePriority(capability.id, priority)}
        />
      )}
    />
  )
}
