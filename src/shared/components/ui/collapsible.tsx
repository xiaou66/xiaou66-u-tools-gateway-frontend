/**
 * shadcn Collapsible 基础组件。
 *
 * 该文件封装 Radix 折叠原语，供导航等需要保留无障碍展开状态的界面组合使用。
 */
import { Collapsible as CollapsiblePrimitive } from 'radix-ui'

/** 提供折叠区域的状态上下文。 */
function Collapsible({
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.Root>) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />
}

/** 触发折叠区域展开或关闭。 */
function CollapsibleTrigger({
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleTrigger>) {
  return (
    <CollapsiblePrimitive.CollapsibleTrigger
      data-slot="collapsible-trigger"
      {...props}
    />
  )
}

/** 仅在展开状态下承载折叠区域内容。 */
function CollapsibleContent({
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleContent>) {
  return (
    <CollapsiblePrimitive.CollapsibleContent
      data-slot="collapsible-content"
      {...props}
    />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
