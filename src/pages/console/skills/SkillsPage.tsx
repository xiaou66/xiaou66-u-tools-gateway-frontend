/**
 * Skill 配置页面。
 *
 * 页面只维护新 Skill Source 和 InstalledSkill 模型；旧普通 Skill CRUD 已被移除。
 */
import { useCallback, useEffect, useState } from 'react'
import { GitBranchPlus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { listInstalledSkills } from '@/features/ai-config/api/skillDrafts'
import {
  applySkillSourceUpdate,
  checkSkillSourceUpdate,
  importGithubSkillSource,
  listSkillSourceEntries,
  listSkillSources,
  rollbackSkillSource,
} from '@/features/ai-config/api/skillSources'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type {
  ImportGithubSkillSourceRequest,
  InstalledSkill,
  SkillEntry,
  SkillSource,
  SkillSourceDiff,
} from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { useSingleLoading } from '@/shared/hooks/useLoading'
import { Segmented } from '@/shared/components/common/segmented'
import { InstalledSkillPanel } from './components/InstalledSkillPanel'
import { SkillSourceImportDialog } from './components/SkillSourceImportDialog'
import { SkillSourcePanel } from './components/SkillSourcePanel'

type SkillView = 'sources' | 'installed'

type SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'

const emptySourceForm: ImportGithubSkillSourceRequest = {
  sourceKey: '',
  name: '',
  repoUrl: '',
  branchOrTag: 'main',
}

/**
 * 提取可展示错误文案。
 */
const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

/**
 * 渲染 Skill 配置页。
 */
export function SkillsPage() {
  const [view, setView] = useState<SkillView>('sources')
  const [sources, setSources] = useState<SkillSource[]>([])
  const [sourceEntries, setSourceEntries] = useState<SkillEntry[]>([])
  const [installedSkills, setInstalledSkills] = useState<InstalledSkill[]>([])
  const [selectedSourceId, setSelectedSourceId] = useState<number | undefined>()
  const [sourceLoading, setSourceLoading] = useState(false)
  const [installedLoading, setInstalledLoading] = useState(false)
  const [sourceDialogOpen, setSourceDialogOpen] = useState(false)
  const [sourceForm, setSourceForm] = useState<ImportGithubSkillSourceRequest>(emptySourceForm)
  const [checkingSourceIds, setCheckingSourceIds] = useState<Set<number>>(() => new Set())
  const [applyingSourceIds, setApplyingSourceIds] = useState<Set<number>>(() => new Set())
  const [sourceDiffs, setSourceDiffs] = useState<Record<number, SkillSourceDiff>>({})
  const [sourceStates, setSourceStates] = useState<Record<number, SkillSourceInlineState>>({})

  const setSourceState = useCallback((sourceId: number, state: SkillSourceInlineState) => {
    setSourceStates((current) => ({ ...current, [sourceId]: state }))
  }, [])

  const addCheckingSource = useCallback((sourceId: number) => {
    setCheckingSourceIds((current) => new Set(current).add(sourceId))
  }, [])

  const removeCheckingSource = useCallback((sourceId: number) => {
    setCheckingSourceIds((current) => {
      const next = new Set(current)
      next.delete(sourceId)
      return next
    })
  }, [])

  const addApplyingSource = useCallback((sourceId: number) => {
    setApplyingSourceIds((current) => new Set(current).add(sourceId))
  }, [])

  const removeApplyingSource = useCallback((sourceId: number) => {
    setApplyingSourceIds((current) => {
      const next = new Set(current)
      next.delete(sourceId)
      return next
    })
  }, [])

  const loadSources = useCallback(async () => {
    setSourceLoading(true)
    try {
      const nextSources = await listSkillSources()
      setSources(nextSources)
      if (!selectedSourceId && nextSources[0]) {
        setSelectedSourceId(nextSources[0].id)
        setSourceEntries(await listSkillSourceEntries(nextSources[0].id))
      }
    } catch (err) {
      toast.error(errorMessage(err, '加载 Skill Source 失败'))
    } finally {
      setSourceLoading(false)
    }
  }, [selectedSourceId])

  const loadInstalledSkills = useCallback(async () => {
    setInstalledLoading(true)
    try {
      setInstalledSkills(await listInstalledSkills())
    } catch (err) {
      toast.error(errorMessage(err, '加载运行态 Skill 失败'))
    } finally {
      setInstalledLoading(false)
    }
  }, [])

  useEffect(() => {
    if (view === 'sources') {
      void loadSources()
    }
    if (view === 'installed') {
      void loadInstalledSkills()
    }
  }, [loadInstalledSkills, loadSources, view])

  const openSourceDialog = () => {
    setSourceForm(emptySourceForm)
    setSourceDialogOpen(true)
  }

  const submitSourceForm = useCallback(async () => {
    try {
      await importGithubSkillSource(sourceForm)
      setSourceDialogOpen(false)
      setView('sources')
      toast.success('Skill Source 已导入，可以在列表中查看条目并检查更新。')
      await loadSources()
    } catch (err) {
      toast.error(errorMessage(err, '导入 Skill Source 失败'))
    }
  }, [loadSources, sourceForm])

  const [submitSourceFormWithLoading, sourceSubmitting] = useSingleLoading(submitSourceForm)

  const selectSource = async (source: SkillSource) => {
    setSelectedSourceId(source.id)
    try {
      setSourceEntries(await listSkillSourceEntries(source.id))
    } catch (err) {
      toast.error(errorMessage(err, '加载 Skill Entry 失败'))
    }
  }

  const checkSingleSource = useCallback(async (source: SkillSource) => {
    addCheckingSource(source.id)
    setSourceState(source.id, 'checking')
    try {
      const nextDiff = await checkSkillSourceUpdate(source.id)
      setSourceDiffs((current) => ({ ...current, [source.id]: nextDiff }))
      setSourceState(source.id, nextDiff.updateAvailable ? 'updateAvailable' : 'current')
      return { source, diff: nextDiff, failed: false }
    } catch (err) {
      setSourceState(source.id, 'failed')
      toast.error(`${source.name} 检查更新失败：${errorMessage(err, '未知错误')}`)
      return { source, failed: true }
    } finally {
      removeCheckingSource(source.id)
    }
  }, [addCheckingSource, removeCheckingSource, setSourceState])

  const checkAllSources = async () => {
    if (sources.length === 0 || checkingSourceIds.size > 0) {
      return
    }
    const results = await Promise.all(sources.map((source) => checkSingleSource(source)))
    const failedCount = results.filter((result) => result.failed).length
    const updateCount = results.filter((result) => result.diff?.updateAvailable).length
    await loadSources()
    if (selectedSourceId) {
      setSourceEntries(await listSkillSourceEntries(selectedSourceId))
    }
    if (failedCount > 0) {
      toast.info(`检查完成：${updateCount} 个来源有更新，${failedCount} 个来源检查失败。`)
      return
    }
    toast.success(updateCount > 0 ? `检查完成：${updateCount} 个来源有更新。` : '检查完成：所有 Skill Source 均为最新。')
  }

  const applySourceUpdate = async (source: SkillSource) => {
    let cachedDiff: SkillSourceDiff | undefined = sourceDiffs[source.id]
    if (!cachedDiff?.targetCommitSha) {
      const result = await checkSingleSource(source)
      cachedDiff = result.diff
    }
    if (!cachedDiff?.targetCommitSha) {
      toast.error('缺少目标版本，无法应用更新。请重新检查更新。')
      setSourceState(source.id, 'failed')
      return
    }
    const entryIds = cachedDiff.entries
      .map((entry) => entry.entryId)
      .filter((entryId): entryId is number => typeof entryId === 'number')
    if (entryIds.length === 0) {
      toast.error('没有可应用的 Skill Entry。')
      setSourceState(source.id, 'current')
      return
    }
    addApplyingSource(source.id)
    setSourceState(source.id, 'applying')
    try {
      await applySkillSourceUpdate({ sourceId: source.id, targetCommitSha: cachedDiff.targetCommitSha, entryIds })
      setSourceState(source.id, 'current')
      setSourceDiffs((current) => {
        const next = { ...current }
        delete next[source.id]
        return next
      })
      toast.success(`${source.name} 已应用更新。`)
      await loadSources()
      await loadInstalledSkills()
      if (selectedSourceId === source.id) {
        setSourceEntries(await listSkillSourceEntries(source.id))
      }
    } catch (err) {
      setSourceState(source.id, 'updateAvailable')
      toast.error(`${source.name} 应用更新失败：${errorMessage(err, '未知错误')}`)
    } finally {
      removeApplyingSource(source.id)
    }
  }

  const rollbackInstalledSkill = async (skill: InstalledSkill) => {
    try {
      await rollbackSkillSource({ installedSkillId: skill.id })
      toast.success('运行态 Skill 已回退到上一版。')
      await loadInstalledSkills()
    } catch (err) {
      toast.error(errorMessage(err, '回退运行态 Skill 失败'))
    }
  }

  const editDirectory = (skill: InstalledSkill) => {
    toast.info(`${skill.name} 的目录编辑入口已定位；下一步会接文件树和 Monaco 编辑器。`)
  }

  return (
    <ResourcePageShell
      title="技能配置"
      description="维护 GitHub Skill Source、同步条目和已安装运行态 Skill。"
      actions={
        <Button variant="outline" onClick={openSourceDialog}>
          <GitBranchPlus data-icon="inline-start" />
          导入 Skill Source
        </Button>
      }
    >
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          value={view}
          options={[
            { label: 'Skill Sources', value: 'sources' },
            { label: '运行态 Skills', value: 'installed' },
          ]}
          onChange={setView}
          ariaLabel="技能配置视图"
        />
        {view === 'sources' && (
          <Button variant="outline" disabled={sources.length === 0 || checkingSourceIds.size > 0} onClick={() => void checkAllSources()}>
            <RefreshCw data-icon="inline-start" className={checkingSourceIds.size > 0 ? 'animate-spin' : undefined} />
            {checkingSourceIds.size > 0 ? '正在检查' : '检查更新'}
          </Button>
        )}
      </div>
      {view === 'sources' && (
        <SkillSourcePanel
          sources={sources}
          selectedSourceId={selectedSourceId}
          entries={sourceEntries}
          loading={sourceLoading}
          sourceStates={sourceStates}
          checkingSourceIds={checkingSourceIds}
          applyingSourceIds={applyingSourceIds}
          onSelectSource={(source) => void selectSource(source)}
          onApplyUpdate={(source) => void applySourceUpdate(source)}
        />
      )}
      {view === 'installed' && (
        <InstalledSkillPanel
          skills={installedSkills}
          loading={installedLoading}
          onEditDirectory={editDirectory}
          onRollback={(skill) => void rollbackInstalledSkill(skill)}
        />
      )}
      <SkillSourceImportDialog
        open={sourceDialogOpen}
        form={sourceForm}
        submitting={sourceSubmitting}
        onOpenChange={setSourceDialogOpen}
          onFormChange={setSourceForm}
          onSubmit={submitSourceFormWithLoading}
      />
    </ResourcePageShell>
  )
}
