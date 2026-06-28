/**
 * Capability 创建与编辑弹窗。
 *
 * 该组件封装能力配置页专属字段，表单状态和提交动作仍由页面入口维护。
 */
import { ResourceFormInput } from '@/features/ai-config/components/ResourceFormInput'
import { ResourceOptionSelect } from '@/features/ai-config/components/ResourceOptionSelect'
import { ResourceTagFields } from '@/features/ai-config/components/ResourceTagFields'
import type { AiCapabilityCreateRequest, CapabilityType, RiskLevel } from '@/features/ai-config/types'
import { CAPABILITY_TYPES, RISK_LEVELS } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { CAPABILITY_TYPE_LABELS, RISK_LEVEL_LABELS } from './capabilityLabels'

/**
 * Capability 表单对象。
 */
export type CapabilityForm = AiCapabilityCreateRequest & {
  /**
   * 存在 id 时表示编辑已有能力，否则表示创建新能力。
   */
  id?: number
}

/**
 * Capability 创建与编辑弹窗属性。
 */
export type CapabilityDialogProps = {
  /**
   * 弹窗是否打开。
   */
  open: boolean
  /**
   * 当前表单对象。
   */
  form: CapabilityForm
  /**
   * 弹窗开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 表单对象变化回调。
   */
  onFormChange: (form: CapabilityForm) => void
  /**
   * 表单提交回调。
   */
  onSubmit: () => Promise<void>
}

/**
 * 渲染能力创建与编辑弹窗。
 */
export function CapabilityDialog({ open, form, onOpenChange, onFormChange, onSubmit }: CapabilityDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑能力' : '创建能力'}</DialogTitle>
          <DialogDescription>能力只维护索引和风险信息，HTTP Tool 第一版不在前端执行。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <ResourceFormInput label="能力标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <ResourceFormInput label="能力名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <CapabilityOptionField
            label="类型"
            value={form.type}
            options={CAPABILITY_TYPES}
            getLabel={(value) => CAPABILITY_TYPE_LABELS[value]}
            onChange={(type) => onFormChange({ ...form, type })}
          />
          <ResourceFormInput
            label="引用 ID"
            type="number"
            value={String(form.refId)}
            onChange={(refId) => onFormChange({ ...form, refId: Number(refId) })}
          />
          <CapabilityOptionField
            label="风险等级"
            value={form.riskLevel}
            options={RISK_LEVELS}
            getLabel={(value) => RISK_LEVEL_LABELS[value]}
            onChange={(riskLevel) => onFormChange({ ...form, riskLevel })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>能力说明</Label>
            <Textarea value={form.description || ''} onChange={(event) => onFormChange({ ...form, description: event.target.value })} />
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
 * Capability 弹窗内带标签的枚举字段。
 */
function CapabilityOptionField<T extends CapabilityType | RiskLevel>({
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
