/**
 * 资源表单输入行。
 *
 * 该组件服务 ai-config 的资源配置表单，统一后台配置页中 Label 与 Input 的
 * 间距和只读处理。它不是 shadcn/ui 原语，因此放在业务域组件目录。
 */
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

/**
 * 资源表单输入行属性。
 */
export type ResourceFormInputProps = {
  /**
   * 字段标签，用于说明该输入项在资源配置中的业务含义。
   */
  label: string
  /**
   * 输入类型，数字类资源 ID 使用 number，其余默认使用 text。
   */
  type?: string
  /**
   * 当前字段值。资源表单统一在页面层维护受控状态。
   */
  value: string
  /**
   * 字段值变化回调。调用方负责把字符串转换为业务需要的类型。
   */
  onChange: (value: string) => void
  /**
   * 是否只读。绑定弹窗中的当前资源 ID 只用于展示，不允许编辑。
   */
  readOnly?: boolean
}

/**
 * 渲染资源配置页的标准输入行。
 */
export function ResourceFormInput({ label, type = 'text', value, onChange, readOnly = false }: ResourceFormInputProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} readOnly={readOnly} />
    </div>
  )
}
