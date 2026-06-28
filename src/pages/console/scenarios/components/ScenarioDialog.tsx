/**
 * Scenario 创建与编辑弹窗。
 *
 * 该组件封装场景本体字段。页面入口继续维护表单状态、提交和刷新流程。
 */
import { ResourceFormInput } from '@/features/ai-config/components/ResourceFormInput'
import { ResourceTagFields } from '@/features/ai-config/components/ResourceTagFields'
import type { AiScenarioCreateRequest } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'

/**
 * Scenario 表单对象。
 */
export type ScenarioForm = AiScenarioCreateRequest & {
  /**
   * 存在 id 时表示编辑已有场景，否则表示创建新场景。
   */
  id?: number
}

/**
 * Scenario 创建与编辑弹窗属性。
 */
export type ScenarioDialogProps = {
  /**
   * 弹窗是否打开。
   */
  open: boolean
  /**
   * 当前表单对象。
   */
  form: ScenarioForm
  /**
   * 弹窗开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 表单对象变化回调。
   */
  onFormChange: (form: ScenarioForm) => void
  /**
   * 表单提交回调。
   */
  onSubmit: () => Promise<void>
}

/**
 * 渲染场景创建与编辑弹窗。
 */
export function ScenarioDialog({ open, form, onOpenChange, onFormChange, onSubmit }: ScenarioDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑场景' : '创建场景'}</DialogTitle>
          <DialogDescription>场景负责组织任务上下文，不直接执行外部工具调用。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <ResourceFormInput label="场景标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <ResourceFormInput label="场景名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <ResourceFormInput
            label="默认工作流标识"
            value={form.defaultWorkflowKey || ''}
            onChange={(defaultWorkflowKey) => onFormChange({ ...form, defaultWorkflowKey })}
          />
          <ResourceFormInput
            label="优先级"
            type="number"
            value={String(form.priority || 0)}
            onChange={(priority) => onFormChange({ ...form, priority: Number(priority) })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>场景说明</Label>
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
