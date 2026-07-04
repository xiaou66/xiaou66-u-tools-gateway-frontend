/**
 * Skill 配置页面。
 *
 * 页面只维护新 Skill Source 和 InstalledSkill 模型；旧普通 Skill CRUD 已被移除。
 */
import { useCallback, useEffect, useState } from 'react'
import { GitBranchPlus } from 'lucide-react'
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
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Segmented } from '@/shared/components/common/segmented'
import { InstalledSkillPanel } from './components/InstalledSkillPanel'
import { SkillSourceImportDialog } from './components/SkillSourceImportDialog'
import { SkillSourcePanel } from './components/SkillSourcePanel'
import { SkillUpdateDiffDrawer } from './components/SkillUpdateDiffDrawer'

type SkillView = 'sources' | 'installed'

const emptySourceForm: ImportGithubSkillSourceRequest = {
  sourceKey: '',
  name: '',
  repoUrl: '',
  branchOrTag: 'main',
}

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
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [sourceDialogOpen, setSourceDialogOpen] = useState(false)
  const [sourceSubmitting, setSourceSubmitting] = useState(false)
  const [sourceForm, setSourceForm] = useState<ImportGithubSkillSourceRequest>(emptySourceForm)
  const [diffDrawerOpen, setDiffDrawerOpen] = useState(false)
  const [diff, setDiff] = useState<SkillSourceDiff | undefined>()
  const [diffSource, setDiffSource] = useState<SkillSource | undefined>()
  const [applying, setApplying] = useState(false)

  const loadSources = useCallback(async () => {
    setSourceLoading(true)
    setError('')
    try {
      const nextSources = await listSkillSources()
      setSources(nextSources)
      if (!selectedSourceId && nextSources[0]) {
        setSelectedSourceId(nextSources[0].id)
        setSourceEntries(await listSkillSourceEntries(nextSources[0].id))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载 Skill Source 失败')
    } finally {
      setSourceLoading(false)
    }
  }, [selectedSourceId])

  const loadInstalledSkills = useCallback(async () => {
    setInstalledLoading(true)
    setError('')
    try {
      setInstalledSkills(await listInstalledSkills())
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载运行态 Skill 失败')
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

  const submitSourceForm = async () => {
    setSourceSubmitting(true)
    setError('')
    setNotice('')
    try {
      await importGithubSkillSource(sourceForm)
      setSourceDialogOpen(false)
      setView('sources')
      setNotice('Skill Source 已导入，可以在列表中查看条目并检查更新。')
      await loadSources()
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入 Skill Source 失败')
    } finally {
      setSourceSubmitting(false)
    }
  }

  const selectSource = async (source: SkillSource) => {
    setSelectedSourceId(source.id)
    setError('')
    try {
      setSourceEntries(await listSkillSourceEntries(source.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载 Skill Entry 失败')
    }
  }

  const checkUpdate = async (source: SkillSource) => {
    setError('')
    setNotice('')
    try {
      const nextDiff = await checkSkillSourceUpdate(source.id)
      setDiff(nextDiff)
      setDiffSource(source)
      setDiffDrawerOpen(true)
      await loadSources()
      if (selectedSourceId === source.id) {
        setSourceEntries(await listSkillSourceEntries(source.id))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '检查 Skill Source 更新失败')
    }
  }

  const applyDiff = async () => {
    if (!diff || !diffSource?.id || !diff.targetCommitSha) {
      return
    }
    setApplying(true)
    setError('')
    try {
      const entryIds = diff.entries.map((entry) => entry.entryId).filter((entryId): entryId is number => typeof entryId === 'number')
      await applySkillSourceUpdate({ sourceId: diffSource.id, targetCommitSha: diff.targetCommitSha, entryIds })
      setDiffDrawerOpen(false)
      setNotice('已应用选中的 Skill Entry 更新。')
      await loadSources()
      await loadInstalledSkills()
    } catch (err) {
      setError(err instanceof Error ? err.message : '应用更新失败')
    } finally {
      setApplying(false)
    }
  }

  const rollbackInstalledSkill = async (skill: InstalledSkill) => {
    setError('')
    setNotice('')
    try {
      await rollbackSkillSource({ installedSkillId: skill.id })
      setNotice('运行态 Skill 已回退到上一版。')
      await loadInstalledSkills()
    } catch (err) {
      setError(err instanceof Error ? err.message : '回退运行态 Skill 失败')
    }
  }

  const editDirectory = (skill: InstalledSkill) => {
    setNotice(`${skill.name} 的目录编辑入口已定位；下一步会接文件树和 Monaco 编辑器。`)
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
      <div className="border-b border-border p-4">
        <Segmented
          value={view}
          options={[
            { label: 'Skill Sources', value: 'sources' },
            { label: '运行态 Skills', value: 'installed' },
          ]}
          onChange={setView}
          ariaLabel="技能配置视图"
        />
      </div>
      {error && (
        <div className="border-b border-border p-4">
          <Alert variant="destructive">
            <AlertTitle>操作失败</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}
      {notice && (
        <div className="border-b border-border p-4">
          <Alert>
            <AlertTitle>状态提示</AlertTitle>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        </div>
      )}
      {view === 'sources' && (
        <SkillSourcePanel
          sources={sources}
          selectedSourceId={selectedSourceId}
          entries={sourceEntries}
          loading={sourceLoading}
          onSelectSource={(source) => void selectSource(source)}
          onCheckUpdate={(source) => void checkUpdate(source)}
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
        onSubmit={submitSourceForm}
      />
      <SkillUpdateDiffDrawer open={diffDrawerOpen} diff={diff} applying={applying} onOpenChange={setDiffDrawerOpen} onApply={applyDiff} />
    </ResourcePageShell>
  )
}
