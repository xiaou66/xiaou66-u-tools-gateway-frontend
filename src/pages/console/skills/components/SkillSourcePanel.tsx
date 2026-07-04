/**
 * Skill Source 面板。
 *
 * 面板负责展示外部来源、来源内 Entry 和更新检查入口；真正的导入、检查和
 * diff 状态由页面层统一维护。
 */
import { GitBranch, RefreshCw } from 'lucide-react'
import type { SkillEntry, SkillSource, SkillSourceUpdateStatus } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { SKILL_SOURCE_STATUS_LABELS } from './skillLabels'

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
  /** 选择来源回调。 */
  onSelectSource: (source: SkillSource) => void
  /** 检查更新回调。 */
  onCheckUpdate: (source: SkillSource) => void
}

/**
 * 渲染 Skill Source 面板。
 */
export function SkillSourcePanel({ sources, selectedSourceId, entries, loading, onSelectSource, onCheckUpdate }: SkillSourcePanelProps) {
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
              sources.map((source) => (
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
                    <SourceStatusBadge status={source.scanStatus} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => onSelectSource(source)}>
                        <GitBranch data-icon="inline-start" />
                        查看条目
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onCheckUpdate(source)}>
                        <RefreshCw data-icon="inline-start" />
                        检查更新
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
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
                  <SourceStatusBadge status={entry.issueStatus || entry.updateStatus} />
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
 * 渲染 Skill Source 状态徽标。
 */
function SourceStatusBadge({ status }: { status: SkillSourceUpdateStatus }) {
  const variant = status === 'UPDATE_AVAILABLE' ? 'default' : status === 'CONFLICT' ? 'destructive' : 'secondary'
  return <Badge variant={variant}>{SKILL_SOURCE_STATUS_LABELS[status] || status}</Badge>
}
