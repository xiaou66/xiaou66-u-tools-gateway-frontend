/**
 * Skill Source 导入弹窗。
 *
 * 该弹窗只负责公开 GitHub 来源导入，私有仓库凭证和本地目录来源后续再扩展。
 */
import { Loader2 } from 'lucide-react'
import type { ImportGithubSkillSourceRequest } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

/**
 * Skill Source 导入弹窗属性。
 */
export type SkillSourceImportDialogProps = {
  /** 弹窗是否打开。 */
  open: boolean
  /** 当前表单。 */
  form: ImportGithubSkillSourceRequest
  /** 是否正在提交。 */
  submitting: boolean
  /** 弹窗开关回调。 */
  onOpenChange: (open: boolean) => void
  /** 表单变化回调。 */
  onFormChange: (form: ImportGithubSkillSourceRequest) => void
  /** 提交回调。 */
  onSubmit: () => Promise<void | undefined>
}

/**
 * 渲染 Skill Source 导入弹窗。
 */
export function SkillSourceImportDialog({ open, form, submitting, onOpenChange, onFormChange, onSubmit }: SkillSourceImportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>导入 Skill Source</DialogTitle>
          <DialogDescription>从公开 GitHub 仓库导入 skills 目录，导入后可检查更新和查看 Entry diff。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <SourceField label="来源标识" value={form.sourceKey} placeholder="例如 superpowers" onChange={(sourceKey) => onFormChange({ ...form, sourceKey })} />
          <SourceField label="来源名称" value={form.name} placeholder="例如 Superpowers" onChange={(name) => onFormChange({ ...form, name })} />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>GitHub 仓库地址</Label>
            <Input value={form.repoUrl} placeholder="https://github.com/owner/repo.git" onChange={(event) => onFormChange({ ...form, repoUrl: event.target.value })} />
          </div>
          <SourceField label="分支或标签" value={form.branchOrTag} placeholder="main" onChange={(branchOrTag) => onFormChange({ ...form, branchOrTag })} />
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={submitting} onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button disabled={submitting} onClick={() => void onSubmit()}>
            {submitting && <Loader2 data-icon="inline-start" className="animate-spin" />}
            {submitting ? '导入中' : '导入'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * 导入表单中的普通文本字段。
 */
function SourceField({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}
