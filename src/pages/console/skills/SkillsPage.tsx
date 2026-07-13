/**
 * Skill 配置页面。
 *
 * 页面只维护新 Skill Source 和 InstalledSkill 模型；来源同步状态、运行态列表
 * 与页面编排拆分为独立 hook，避免权限入口和远端更新流程互相耦合。
 */
import { useCallback, useEffect, useState } from 'react'
import { GitBranchPlus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { PERMISSIONS } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import { listInstalledSkills, publishActiveSkillDraft } from '@/features/ai-config/api/skillDrafts'
import {
  applySkillSourceUpdate,
  checkSkillSourceUpdate,
  importGithubSkillSource,
  listSkillSourceEntries,
  listSkillSources,
  rollbackSkillSource,
} from '@/features/ai-config/api/skillSources'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type { ImportGithubSkillSourceRequest, InstalledSkill, SkillEntry, SkillSource, SkillSourceDiff } from '@/features/ai-config/types'
import { Segmented } from '@/shared/components/common/segmented'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { useSingleLoading } from '@/shared/hooks/useLoading'
import { InstalledSkillPanel } from './components/InstalledSkillPanel'
import { SkillSourceImportDialog } from './components/SkillSourceImportDialog'
import { SkillSourcePanel } from './components/SkillSourcePanel'

/** Skill 页面当前数据视图。 */
type SkillView = 'sources' | 'installed'
/** Skill Source 行内操作状态。 */
type SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'

/** Skill Source 导入表单初始值。 */
const emptySourceForm: ImportGithubSkillSourceRequest = {
  sourceKey: '',
  name: '',
  repoUrl: '',
  branchOrTag: 'main',
}

/** 提取可展示错误文案。 */
const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

/** 维护来源与运行态 Skill 集合，并仅加载当前视图需要的数据。 */
function useSkillCollections(view: SkillView) {
  const [sources, setSources] = useState<SkillSource[]>([])
  const [sourceEntries, setSourceEntries] = useState<SkillEntry[]>([])
  const [installedSkills, setInstalledSkills] = useState<InstalledSkill[]>([])
  const [selectedSourceId, setSelectedSourceId] = useState<number | undefined>()
  const [sourceLoading, setSourceLoading] = useState(false)
  const [installedLoading, setInstalledLoading] = useState(false)

  /** 读取来源列表，并在首次加载时自动选择首个来源。 */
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

  /** 读取当前运行态 Skill 列表。 */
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
    if (view === 'sources') void loadSources()
    if (view === 'installed') void loadInstalledSkills()
  }, [loadInstalledSkills, loadSources, view])

  /** 切换来源并读取该来源的条目。 */
  const selectSource = async (source: SkillSource) => {
    setSelectedSourceId(source.id)
    try {
      setSourceEntries(await listSkillSourceEntries(source.id))
    } catch (err) {
      toast.error(errorMessage(err, '加载 Skill Entry 失败'))
    }
  }

  return {
    sources, sourceEntries, installedSkills, selectedSourceId, sourceLoading, installedLoading,
    setSourceEntries, loadSources, loadInstalledSkills, selectSource,
  }
}

/** 维护检查、应用和来源行内状态，确保单行操作不会阻塞其他来源。 */
function useSkillSourceActivity() {
  const [checkingSourceIds, setCheckingSourceIds] = useState<Set<number>>(() => new Set())
  const [applyingSourceIds, setApplyingSourceIds] = useState<Set<number>>(() => new Set())
  const [sourceDiffs, setSourceDiffs] = useState<Record<number, SkillSourceDiff>>({})
  const [sourceStates, setSourceStates] = useState<Record<number, SkillSourceInlineState>>({})
  /** 更新来源的行内操作状态。 */
  const setSourceState = (sourceId: number, state: SkillSourceInlineState) => {
    setSourceStates((current) => ({ ...current, [sourceId]: state }))
  }
  /** 标记来源是否正在检查。 */
  const markChecking = (sourceId: number, active: boolean) => setCheckingSourceIds((current) => updateIdSet(current, sourceId, active))
  /** 标记来源是否正在应用。 */
  const markApplying = (sourceId: number, active: boolean) => setApplyingSourceIds((current) => updateIdSet(current, sourceId, active))
  return {
    checkingSourceIds, applyingSourceIds, sourceDiffs, sourceStates,
    setSourceDiffs, setSourceState, markChecking, markApplying,
  }
}

/** 返回添加或移除指定 ID 后的新集合，避免直接修改 React 状态。 */
function updateIdSet(current: Set<number>, sourceId: number, active: boolean): Set<number> {
  const next = new Set(current)
  if (active) next.add(sourceId)
  else next.delete(sourceId)
  return next
}

/** 编排 Skill Source 检查与应用更新流程。 */
function useSkillUpdateActions(
  collections: ReturnType<typeof useSkillCollections>,
  activity: ReturnType<typeof useSkillSourceActivity>,
) {
  /** 检查单个来源并记录可应用 diff。 */
  const checkSingleSource = async (source: SkillSource) => {
    activity.markChecking(source.id, true)
    activity.setSourceState(source.id, 'checking')
    try {
      const diff = await checkSkillSourceUpdate(source.id)
      activity.setSourceDiffs((current) => ({ ...current, [source.id]: diff }))
      activity.setSourceState(source.id, diff.updateAvailable ? 'updateAvailable' : 'current')
      return { source, diff, failed: false }
    } catch (err) {
      activity.setSourceState(source.id, 'failed')
      toast.error(`${source.name} 检查更新失败：${errorMessage(err, '未知错误')}`)
      return { source, failed: true }
    } finally {
      activity.markChecking(source.id, false)
    }
  }

  /** 并行检查全部来源并汇总结果。 */
  const checkAllSources = async () => {
    if (collections.sources.length === 0 || activity.checkingSourceIds.size > 0) return
    const results = await Promise.all(collections.sources.map(checkSingleSource))
    const failedCount = results.filter((result) => result.failed).length
    const updateCount = results.filter((result) => result.diff?.updateAvailable).length
    await collections.loadSources()
    if (collections.selectedSourceId) {
      collections.setSourceEntries(await listSkillSourceEntries(collections.selectedSourceId))
    }
    if (failedCount > 0) {
      toast.info(`检查完成：${updateCount} 个来源有更新，${failedCount} 个来源检查失败。`)
      return
    }
    toast.success(updateCount > 0 ? `检查完成：${updateCount} 个来源有更新。` : '检查完成：所有 Skill Source 均为最新。')
  }

  /** 应用已检查来源的可用条目，并刷新来源和运行态数据。 */
  const applySourceUpdate = async (source: SkillSource) => {
    let diff: SkillSourceDiff | undefined = activity.sourceDiffs[source.id]
    if (!diff?.targetCommitSha) diff = (await checkSingleSource(source)).diff
    if (!diff?.targetCommitSha) {
      toast.error('缺少目标版本，无法应用更新。请重新检查更新。')
      activity.setSourceState(source.id, 'failed')
      return
    }
    const entryIds = diff.entries.map((entry) => entry.entryId).filter((id): id is number => typeof id === 'number')
    if (entryIds.length === 0) {
      toast.error('没有可应用的 Skill Entry。')
      activity.setSourceState(source.id, 'current')
      return
    }
    activity.markApplying(source.id, true)
    activity.setSourceState(source.id, 'applying')
    try {
      await applySkillSourceUpdate({ sourceId: source.id, targetCommitSha: diff.targetCommitSha, entryIds })
      activity.setSourceState(source.id, 'current')
      activity.setSourceDiffs((current) => removeSourceDiff(current, source.id))
      toast.success(`${source.name} 已应用更新。`)
      await collections.loadSources()
      await collections.loadInstalledSkills()
      if (collections.selectedSourceId === source.id) {
        collections.setSourceEntries(await listSkillSourceEntries(source.id))
      }
    } catch (err) {
      activity.setSourceState(source.id, 'updateAvailable')
      toast.error(`${source.name} 应用更新失败：${errorMessage(err, '未知错误')}`)
    } finally {
      activity.markApplying(source.id, false)
    }
  }
  return { checkAllSources, applySourceUpdate }
}

/** 移除已应用来源的缓存 diff。 */
function removeSourceDiff(current: Record<number, SkillSourceDiff>, sourceId: number) {
  const next = { ...current }
  delete next[sourceId]
  return next
}

/** 渲染 Skill 配置页。 */
export function SkillsPage() {
  const { hasPermission } = useAuth()
  const [view, setView] = useState<SkillView>('sources')
  const [sourceDialogOpen, setSourceDialogOpen] = useState(false)
  const [sourceForm, setSourceForm] = useState<ImportGithubSkillSourceRequest>(emptySourceForm)
  const [publishingSkill, setPublishingSkill] = useState<InstalledSkill | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [boundaryError, setBoundaryError] = useState<TypeError | null>(null)
  const collections = useSkillCollections(view)
  const activity = useSkillSourceActivity()
  const updates = useSkillUpdateActions(collections, activity)
  const canImport = hasPermission(PERMISSIONS.AI_SKILL_IMPORT)
  const canCheckUpdate = hasPermission(PERMISSIONS.AI_SKILL_CHECK_UPDATE)
  const canApplyUpdate = hasPermission(PERMISSIONS.AI_SKILL_APPLY_UPDATE)
  const canEdit = hasPermission(PERMISSIONS.AI_SKILL_EDIT)
  const canRollback = hasPermission(PERMISSIONS.AI_SKILL_ROLLBACK)
  const canPublish = hasPermission(PERMISSIONS.AI_SKILL_PUBLISH)

  /** 导入来源后关闭弹窗并刷新来源视图。 */
  const submitSourceForm = useCallback(async () => {
    try {
      await importGithubSkillSource(sourceForm)
      setSourceDialogOpen(false)
      setView('sources')
      toast.success('Skill Source 已导入，可以在列表中查看条目并检查更新。')
      await collections.loadSources()
    } catch (err) {
      toast.error(errorMessage(err, '导入 Skill Source 失败'))
    }
  }, [collections, sourceForm])
  const [submitSourceFormWithLoading, sourceSubmitting] = useSingleLoading(submitSourceForm)

  /** 回滚运行态 Skill 并刷新列表。 */
  const rollbackInstalledSkill = async (skill: InstalledSkill) => {
    try {
      await rollbackSkillSource({ installedSkillId: skill.id })
      toast.success('运行态 Skill 已回退到上一版。')
      await collections.loadInstalledSkills()
    } catch (err) {
      toast.error(errorMessage(err, '回退运行态 Skill 失败'))
    }
  }

  /** 直接发布 CUSTOM Skill 已有活跃草稿，避免发布权限隐式获得编辑能力。 */
  const publishCustomSkill = async () => {
    if (!publishingSkill || publishingSkill.originType !== 'CUSTOM' || !canPublish) return
    setPublishing(true)
    try {
      await publishActiveSkillDraft(publishingSkill.id)
      setPublishingSkill(null)
      toast.success('CUSTOM Skill 已发布。')
      await collections.loadInstalledSkills()
    } catch (reason) {
      if (reason instanceof Error) {
        toast.error(reason.message)
      } else {
        setBoundaryError(new TypeError('Skill 发布 API 边界收到非 Error 异常'))
      }
    } finally {
      setPublishing(false)
    }
  }

  if (boundaryError) throw boundaryError

  return (
    <ResourcePageShell
      title="技能配置"
      description="维护 GitHub Skill Source、同步条目和已安装运行态 Skill。"
      actions={canImport ? <ImportSourceButton onClick={() => { setSourceForm(emptySourceForm); setSourceDialogOpen(true) }} /> : undefined}
    >
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <Segmented value={view} options={[{ label: 'Skill Sources', value: 'sources' }, { label: '运行态 Skills', value: 'installed' }]} onChange={setView} ariaLabel="技能配置视图" />
        {view === 'sources' && canCheckUpdate && (
          <Button variant="outline" disabled={collections.sources.length === 0 || activity.checkingSourceIds.size > 0} onClick={() => void updates.checkAllSources()}>
            <RefreshCw data-icon="inline-start" className={activity.checkingSourceIds.size > 0 ? 'animate-spin' : undefined} />
            {activity.checkingSourceIds.size > 0 ? '正在检查' : '检查更新'}
          </Button>
        )}
      </div>
      {view === 'sources' && <SkillSourcePanel
        sources={collections.sources}
        selectedSourceId={collections.selectedSourceId}
        entries={collections.sourceEntries}
        loading={collections.sourceLoading}
        sourceStates={activity.sourceStates}
        checkingSourceIds={activity.checkingSourceIds}
        applyingSourceIds={activity.applyingSourceIds}
        canApplyUpdate={canApplyUpdate}
        onSelectSource={(source) => void collections.selectSource(source)}
        onApplyUpdate={(source) => void updates.applySourceUpdate(source)}
      />}
      {view === 'installed' && <InstalledSkillPanel
        skills={collections.installedSkills}
        loading={collections.installedLoading}
        actions={{ edit: canEdit, rollback: canRollback, publish: canPublish }}
        onEditDirectory={(skill) => toast.info(`${skill.name} 的目录编辑入口已定位；下一步会接文件树和 Monaco 编辑器。`)}
        onRollback={(skill) => void rollbackInstalledSkill(skill)}
        onPublish={setPublishingSkill}
      />}
      <SkillSourceImportDialog
        open={sourceDialogOpen}
        form={sourceForm}
        submitting={sourceSubmitting}
        onOpenChange={setSourceDialogOpen}
        onFormChange={setSourceForm}
        onSubmit={submitSourceFormWithLoading}
      />
      <AlertDialog open={Boolean(publishingSkill)} onOpenChange={(open) => { if (!open && !publishing) setPublishingSkill(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>确认发布 CUSTOM Skill？</AlertDialogTitle><AlertDialogDescription>发布会切换当前运行态快照，并立即影响后续运行时清单。请求只引用已安装 Skill，不传输草稿文件内容。</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={publishing}>取消</AlertDialogCancel><AlertDialogAction disabled={publishing} onClick={(event) => { event.preventDefault(); void publishCustomSkill() }}>确认发布</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ResourcePageShell>
  )
}

/** 渲染来源导入命令。 */
function ImportSourceButton({ onClick }: { onClick: () => void }) {
  return <Button variant="outline" onClick={onClick}><GitBranchPlus data-icon="inline-start" />导入 Skill Source</Button>
}
