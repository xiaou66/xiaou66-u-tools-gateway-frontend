/**
 * 项目场景关系选择抽屉。
 *
 * 该组件把项目已绑定关系和场景候选列表合并成本地临时选择集合，保存时只提交
 * 新增和移除差异，避免全量替换误清空项目场景关系。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { listProjectScenarioRelations, syncProjectScenarios } from '@/features/ai-config/api/relations'
import { pageScenarios } from '@/features/ai-config/api/scenarios'
import { RelationSelectionDrawer } from '@/features/ai-config/components/RelationSelectionDrawer'
import type { SelectionFilter } from '@/features/ai-config/components/RelationSelectionToolbar'
import type { AiProject, AiScenario, CommonStatus } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { ProjectScenarioOptionCard } from './ProjectScenarioOptionCard'

const PAGE_SIZE = 100

/**
 * 项目场景选择抽屉属性。
 */
export type ProjectScenarioSelectionDrawerProps = {
  /**
   * 当前项目。为空时抽屉关闭。
   */
  project: AiProject | null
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
 * 渲染项目场景选择抽屉。
 */
export function ProjectScenarioSelectionDrawer({ project, onOpenChange, onSaved }: ProjectScenarioSelectionDrawerProps) {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [selectionFilter, setSelectionFilter] = useState<SelectionFilter>('all')
  const [data, setData] = useState<PageResult<AiScenario>>({ list: [], total: 0 })
  const [initialSelectedIds, setInitialSelectedIds] = useState<Set<number>>(new Set())
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (!project) {
      return
    }
    setLoading(true)
    setError('')
    try {
      const [nextData, rels] = await Promise.all([
        pageScenarios({ pageNo: 1, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }),
        listProjectScenarioRelations(project.id),
      ])
      const nextSelectedIds = new Set(rels.map((rel) => rel.scenarioId))
      setData(nextData)
      setInitialSelectedIds(nextSelectedIds)
      setSelectedIds(new Set(nextSelectedIds))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载项目场景关系失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, project, status])

  useEffect(() => {
    if (project) {
      void loadData()
    }
  }, [loadData, project])

  const visibleItems = useMemo(
    () =>
      data.list.filter((scenario) => {
        if (selectionFilter === 'checked') {
          return selectedIds.has(scenario.id)
        }
        if (selectionFilter === 'unchecked') {
          return !selectedIds.has(scenario.id)
        }
        return true
      }),
    [data.list, selectedIds, selectionFilter],
  )

  const addScenarioIds = useMemo(
    () => [...selectedIds].filter((id) => !initialSelectedIds.has(id)),
    [initialSelectedIds, selectedIds],
  )
  const removeScenarioIds = useMemo(
    () => [...initialSelectedIds].filter((id) => !selectedIds.has(id)),
    [initialSelectedIds, selectedIds],
  )

  const setChecked = (scenarioId: number, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(scenarioId)
      } else {
        next.delete(scenarioId)
      }
      return next
    })
  }

  const save = async () => {
    if (!project) {
      return
    }
    setSaving(true)
    setError('')
    try {
      await syncProjectScenarios({ projectId: project.id, addScenarioIds, removeScenarioIds })
      onOpenChange(false)
      await onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存项目场景关系失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <RelationSelectionDrawer
      open={Boolean(project)}
      title={project ? `绑定场景：${project.name}` : '绑定场景'}
      description="在完整场景候选池中维护当前项目可用场景，保存时只提交关系差异。"
      keyword={keyword}
      status={status}
      selectionFilter={selectionFilter}
      items={visibleItems}
      loading={loading}
      saving={saving}
      error={error}
      addCount={addScenarioIds.length}
      removeCount={removeScenarioIds.length}
      hasChanges={addScenarioIds.length > 0 || removeScenarioIds.length > 0}
      onOpenChange={onOpenChange}
      onKeywordChange={setKeyword}
      onStatusChange={setStatus}
      onSelectionFilterChange={setSelectionFilter}
      onSearch={loadData}
      onRetry={loadData}
      onSave={save}
      renderItem={(scenario) => (
        <ProjectScenarioOptionCard
          key={scenario.id}
          scenario={scenario}
          checked={selectedIds.has(scenario.id)}
          onCheckedChange={(checked) => setChecked(scenario.id, checked)}
        />
      )}
    />
  )
}
