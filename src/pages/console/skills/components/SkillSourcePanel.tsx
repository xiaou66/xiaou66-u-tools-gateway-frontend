/**
 * Skill Source 面板。
 *
 * 面板负责展示外部来源、来源内 Entry 和更新应用入口；真正的导入、检查和
 * diff 状态由页面层统一维护，面板只转发用户意图。
 */
import { GitBranch, Loader2 } from 'lucide-react'
import type { SkillEntry, SkillSource, SkillSourceUpdateStatus } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { SKILL_SOURCE_STATUS_LABELS } from './skillLabels'

/**
 * Skill Source 行内操作态。
 */
export type SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'

/**
 * Skill Source 面板属性。
 */
export type SkillSourcePanelProps = {
  /** 来源列表。 */
  sources: SkillSource[]
  /** 当前选中的来源 ID。 */
  selectedSourceId?: number
  /** 当前选中来源下的 Entry 列表。 */
  entries: SkillEntry[]
  /** 是否正在加载来源。 */
  loading: boolean
  /** 来源行内操作状态。 */
  sourceStates: Record<number, SkillSourceInlineState>
  /** 正在检查的来源集合，用于禁用重复操作。 */
  checkingSourceIds: Set<number>
  /** 正在应用更新的来源集合，用于禁用重复操作。 */
  applyingSourceIds: Set<number>
  /** 是否可应用 Skill Source 更新。 */
  canApplyUpdate: boolean
  /** 选择来源回调。 */
  onSelectSource: (source: SkillSource) => void
  /** 应用来源更新回调。 */
  onApplyUpdate: (source: SkillSource) => void
}

/**
 * 渲染 Skill Source 面板。
 */
export function SkillSourcePanel({
  sources,
  selectedSourceId,
  entries,
  loading,
  sourceStates,
  checkingSourceIds,
  applyingSourceIds,
  canApplyUpdate,
  onSelectSource,
  onApplyUpdate,
}: SkillSourcePanelProps) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>来源</TableHead>
              <TableHead>仓库</TableHead>
              <TableHead>分支</TableHead>
              <TableHead>适配器</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-sm text-muted-foreground">
                  {loading ? '正在加载 Skill Source...' : '暂无 Skill Source，请先点击右上角导入。'}
                </TableCell>
              </TableRow>
            ) : (
              sources.map((source) => {
                const inlineState = sourceStates[source.id] || 'idle'
                const checking = checkingSourceIds.has(source.id)
                const applying = applyingSourceIds.has(source.id)

                return (
                  <TableRow key={source.id} data-state={source.id === selectedSourceId ? 'selected' : undefined}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{source.name}</span>
                        <span className="text-xs text-muted-foreground">{source.sourceKey}</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-80 truncate text-sm text-muted-foreground">{source.repoUrl}</TableCell>
                    <TableCell>{source.branchOrTag || '-'}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 text-sm">
                        <span>{source.adapterType || '-'}</span>
                        <span className="text-xs text-muted-foreground">{source.manifestType || 'NONE'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <SourceStatusBadge
                        source={source}
                        inlineState={inlineState}
                        checking={checking}
                        applying={applying}
                        canApplyUpdate={canApplyUpdate}
                        onApplyUpdate={onApplyUpdate}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => onSelectSource(source)}>
                          <GitBranch data-icon="inline-start" />
                          查看条目
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      <SourceEntryTable entries={entries} />
    </div>
  )
}

/**
 * 渲染来源内 Entry 表格。
 */
function SourceEntryTable({ entries }: { entries: SkillEntry[] }) {
  return (
    <div className="rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Entry</TableHead>
            <TableHead>路径</TableHead>
            <TableHead>版本</TableHead>
            <TableHead>安装项</TableHead>
            <TableHead>状态</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center text-sm text-muted-foreground">
                选择一个 Skill Source 后查看它包含的 Skill Entry。
              </TableCell>
            </TableRow>
          ) : (
            entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{entry.name}</span>
                    <span className="text-xs text-muted-foreground">{entry.entryKey}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{entry.relativePath}</TableCell>
                <TableCell>{entry.declaredVersion || '-'}</TableCell>
                <TableCell>{entry.installedSkillId || '-'}</TableCell>
                <TableCell>
                  <EntryStatusBadge status={entry.issueStatus || entry.updateStatus} />
                  {entry.issueSummary && <div className="mt-1 text-xs text-muted-foreground">{entry.issueSummary}</div>}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * 渲染 Skill Entry 状态徽标。
 */
function EntryStatusBadge({ status }: { status: SkillSourceUpdateStatus }) {
  const variant = status === 'UPDATE_AVAILABLE' ? 'default' : status === 'CONFLICT' || status === 'CHECK_FAILED' ? 'destructive' : 'secondary'
  return <Badge variant={variant}>{SKILL_SOURCE_STATUS_LABELS[status] || status}</Badge>
}

/**
 * 渲染 Skill Source 状态徽标。
 *
 * 行内操作态优先于后端持久状态，保证批量检查和应用更新期间能立即给出反馈。
 * 只有“有更新”允许点击，避免检查中或应用中重复触发远端请求。
 */
function SourceStatusBadge({
  source,
  inlineState,
  checking,
  applying,
  canApplyUpdate,
  onApplyUpdate,
}: {
  source: SkillSource
  inlineState: SkillSourceInlineState
  checking: boolean
  applying: boolean
  canApplyUpdate: boolean
  onApplyUpdate: (source: SkillSource) => void
}) {
  if (checking || inlineState === 'checking') {
    return (
      <Badge variant="secondary" className="gap-1">
        <Loader2 className="animate-spin" />
        正在检查
      </Badge>
    )
  }
  if (applying || inlineState === 'applying') {
    return (
      <Badge variant="secondary" className="gap-1">
        <Loader2 className="animate-spin" />
        应用中
      </Badge>
    )
  }
  if (inlineState === 'updateAvailable' || source.scanStatus === 'UPDATE_AVAILABLE') {
    if (!canApplyUpdate) {
      return <Badge>有更新</Badge>
    }
    return (
      <button type="button" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onApplyUpdate(source)}>
        <Badge className="cursor-pointer">有更新</Badge>
      </button>
    )
  }
  if (inlineState === 'failed' || source.scanStatus === 'CHECK_FAILED') {
    return <Badge variant="destructive">检查失败</Badge>
  }
  const variant = source.scanStatus === 'CONFLICT' ? 'destructive' : 'secondary'
  return <Badge variant={variant}>{SKILL_SOURCE_STATUS_LABELS[source.scanStatus as SkillSourceUpdateStatus] || source.scanStatus}</Badge>
}
