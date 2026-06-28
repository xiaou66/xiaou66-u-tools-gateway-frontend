/**
 * Skill 创建与编辑弹窗。
 *
 * 该组件封装技能内容、内容格式和标签字段。页面入口仍负责表单状态和提交流程。
 */
import { ResourceFormInput } from '@/features/ai-config/components/ResourceFormInput'
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceTagFields } from '@/features/ai-config/components/ResourceTagFields'
import type { AiSkillCreateRequest, ContentFormat, SkillType } from '@/features/ai-config/types'
import { CONTENT_FORMATS, SKILL_TYPES } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { CONTENT_FORMAT_LABELS, SKILL_TYPE_LABELS } from './skillLabels'

/**
 * Skill 表单对象。
 */
export type SkillForm = AiSkillCreateRequest & {
  /**
   * 存在 id 时表示编辑已有技能，否则表示创建新技能。
   */
  id?: number
}

/**
 * Skill 创建与编辑弹窗属性。
 */
export type SkillDialogProps = {
  /**
   * 弹窗是否打开。
   */
  open: boolean
  /**
   * 当前表单对象。
   */
  form: SkillForm
  /**
   * 弹窗开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 表单对象变化回调。
   */
  onFormChange: (form: SkillForm) => void
  /**
   * 表单提交回调。
   */
  onSubmit: () => Promise<void>
}

/**
 * 渲染技能创建与编辑弹窗。
 */
export function SkillDialog({ open, form, onOpenChange, onFormChange, onSubmit }: SkillDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑技能' : '创建技能'}</DialogTitle>
          <DialogDescription>技能内容会返回给客户端阅读，避免在这里配置可执行外部调用。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <ResourceFormInput label="技能标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <ResourceFormInput label="技能名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <SkillOptionField
            label="类型"
            value={form.type}
            options={SKILL_TYPES}
            getLabel={(value) => SKILL_TYPE_LABELS[value]}
            onChange={(type) => onFormChange({ ...form, type })}
          />
          <ResourceFormInput label="版本" value={form.version} onChange={(version) => onFormChange({ ...form, version })} />
          <SkillOptionField
            label="内容格式"
            value={form.contentFormat}
            options={CONTENT_FORMATS}
            getLabel={(value) => CONTENT_FORMAT_LABELS[value]}
            onChange={(contentFormat) => onFormChange({ ...form, contentFormat })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>技能内容</Label>
            <Textarea className="min-h-56 font-mono" value={form.content} onChange={(event) => onFormChange({ ...form, content: event.target.value })} />
          </div>
          <ResourceTagFields form={form} onFormChange={onFormChange} techStackPlaceholder="例如 Java" />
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

/**
 * Skill 弹窗内带标签的枚举字段。
 */
function SkillOptionField<T extends SkillType | ContentFormat>({
  label,
  value,
  options,
  getLabel,
  onChange,
}: {
  /**
   * 字段标签。
   */
  label: string
  /**
   * 当前枚举值。
   */
  value: T
  /**
   * 可选枚举值。
   */
  options: readonly T[]
  /**
   * 枚举展示文案映射。
   */
  getLabel: (value: T) => string
  /**
   * 枚举变化回调。
   */
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <ResourceOptionSelect value={value} options={options} getLabel={getLabel} onChange={(nextValue) => nextValue && onChange(nextValue)} />
    </div>
  )
}
