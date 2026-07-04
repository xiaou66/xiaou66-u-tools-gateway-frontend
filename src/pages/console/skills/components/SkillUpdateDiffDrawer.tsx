/**
 * Skill Source 更新 Diff 抽屉。
 *
 * 抽屉展示来源级 commit 变化、Entry 变化和文件变化；应用更新仍按 Entry 粒度，
 * 文件 diff 只用于管理员判断风险。
 */
import type { SkillSourceDiff } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/**
 * Skill 更新 Diff 抽屉属性。
 */
export type SkillUpdateDiffDrawerProps = {
  /** 抽屉是否打开。 */
  open: boolean
  /** 当前 diff。 */
  diff?: SkillSourceDiff
  /** 是否正在应用。 */
  applying: boolean
  /** 抽屉开关回调。 */
  onOpenChange: (open: boolean) => void
  /** 应用全部可应用 Entry。 */
  onApply: () => Promise<void>
}

/**
 * 渲染 Skill Source 更新 Diff 抽屉。
 */
export function SkillUpdateDiffDrawer({ open, diff, applying, onOpenChange, onApply }: SkillUpdateDiffDrawerProps) {
  const changedEntries = diff?.entries.filter((entry) => typeof entry.entryId === 'number') || []

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Skill Source 更新 Diff</DrawerTitle>
          <DrawerDescription>
            {diff ? `${shortSha(diff.currentCommitSha)} -> ${shortSha(diff.targetCommitSha)}` : '检查更新后会在这里展示 Entry 和文件变化。'}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          {!diff ? (
            <div className="rounded-lg border border-border p-6 text-center text-sm text-muted-foreground">暂无 diff 数据。</div>
          ) : diff.entries.length === 0 ? (
            <div className="rounded-lg border border-border p-6 text-center text-sm text-muted-foreground">当前来源没有可应用更新。</div>
          ) : (
            diff.entries.map((entry) => (
              <div key={`${entry.entryKey}-${entry.status}`} className="rounded-lg border border-border">
                <div className="flex items-center justify-between border-b border-border p-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{entry.entryKey}</span>
                    <span className="text-xs text-muted-foreground">{entry.files.length} 个文件变化</span>
                  </div>
                  <Badge>{entry.status}</Badge>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>文件</TableHead>
                      <TableHead>变化</TableHead>
                      <TableHead>旧 hash</TableHead>
                      <TableHead>新 hash</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entry.files.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-16 text-center text-sm text-muted-foreground">
                          无文件级变化。
                        </TableCell>
                      </TableRow>
                    ) : (
                      entry.files.map((file) => (
                        <TableRow key={`${entry.entryKey}-${file.relativePath}`}>
                          <TableCell className="font-mono text-xs">{file.relativePath}</TableCell>
                          <TableCell>{file.changeType}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">{shortSha(file.oldHash)}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">{shortSha(file.newHash)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            ))
          )}
        </div>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
            <Button disabled={!diff?.updateAvailable || changedEntries.length === 0 || applying} onClick={() => void onApply()}>
              {applying ? '应用中' : '应用全部 Entry'}
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

/**
 * 缩短 hash/commit 展示，完整值仍保留在接口数据中。
 */
function shortSha(value?: string) {
  if (!value) {
    return '-'
  }
  return value.length > 12 ? value.slice(0, 12) : value
}
