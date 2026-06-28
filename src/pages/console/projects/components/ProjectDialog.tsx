/**
 * Project 创建与编辑弹窗。
 *
 * 该组件封装项目元数据字段。页面入口继续维护表单状态、提交和刷新流程。
 */
import { ResourceFormInput } from '@/features/ai-config/components/ResourceFormInput'
import { ResourceTagFields } from '@/features/ai-config/components/ResourceTagFields'
import type { AiProjectCreateRequest } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'

/**
 * Project 表单对象。
 */
export type ProjectForm = AiProjectCreateRequest & {
  /**
   * 存在 id 时表示编辑已有项目，否则表示创建新项目。
   */
  id?: number
}

/**
 * Project 创建与编辑弹窗属性。
 */
export type ProjectDialogProps = {
  /**
   * 弹窗是否打开。
   */
  open: boolean
  /**
   * 当前表单对象。
   */
  form: ProjectForm
  /**
   * 弹窗开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 表单对象变化回调。
   */
  onFormChange: (form: ProjectForm) => void
  /**
   * 表单提交回调。
   */
  onSubmit: () => Promise<void>
}

/**
 * 渲染项目创建与编辑弹窗。
 */
export function ProjectDialog({ open, form, onOpenChange, onFormChange, onSubmit }: ProjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑项目' : '创建项目'}</DialogTitle>
          <DialogDescription>项目只维护上下文元数据，不保存源码地址或本地路径。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <ResourceFormInput label="项目标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <ResourceFormInput label="项目名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <ResourceFormInput label="展示名称" value={form.displayName || ''} onChange={(displayName) => onFormChange({ ...form, displayName })} />
          <ResourceFormInput
            label="默认场景标识"
            value={form.defaultScenarioKey || ''}
            onChange={(defaultScenarioKey) => onFormChange({ ...form, defaultScenarioKey })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>项目说明</Label>
            <Textarea value={form.description || ''} onChange={(event) => onFormChange({ ...form, description: event.target.value })} />
          </div>
          <ResourceTagFields form={form} onFormChange={onFormChange} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={() => void onSubmit()}>{form.id ? '保存' : '创建'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
