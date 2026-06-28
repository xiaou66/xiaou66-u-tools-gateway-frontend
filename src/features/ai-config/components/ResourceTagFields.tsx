/**
 * 资源标签字段组。
 *
 * ai-config 资源统一区分普通标签和技术栈标签。该组件只封装字段组合与文案，
 * 表单对象仍由页面维护，避免把资源提交流程藏入通用组件。
 */
import { TagInput } from '@/features/ai-config/components/TagInput'
import { Label } from '@/shared/components/ui/label'

/**
 * 带资源标签字段的表单对象。
 */
export type ResourceTagForm = {
  /**
   * 普通业务标签。
   */
  tagNames: string[]
  /**
   * 技术栈标签。
   */
  techStackNames: string[]
}

/**
 * 资源标签字段组属性。
 */
export type ResourceTagFieldsProps<T extends ResourceTagForm> = {
  /**
   * 当前表单对象。调用方负责维护完整表单状态。
   */
  form: T
  /**
   * 表单对象变化回调。
   */
  onFormChange: (form: T) => void
  /**
   * 技术栈标签输入提示。
   */
  techStackPlaceholder?: string
}

/**
 * 渲染普通标签和技术栈标签字段。
 */
export function ResourceTagFields<T extends ResourceTagForm>({
  form,
  onFormChange,
  techStackPlaceholder = '例如 Java, Spring Boot',
}: ResourceTagFieldsProps<T>) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label>普通标签</Label>
        <TagInput value={form.tagNames} onChange={(tagNames) => onFormChange({ ...form, tagNames })} placeholder="回车或逗号添加" />
      </div>
      <div className="flex flex-col gap-2">
        <Label>技术栈标签</Label>
        <TagInput
          value={form.techStackNames}
          onChange={(techStackNames) => onFormChange({ ...form, techStackNames })}
          placeholder={techStackPlaceholder}
        />
      </div>
    </>
  )
}
