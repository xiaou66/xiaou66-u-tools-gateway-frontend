/**
 * shadcn 标签组件。
 *
 * 该文件提供表单标签的通用封装，用于在项目中统一字段标题的视觉和可访问性
 * 语义。底层使用 Radix Label，以便点击标签时能正确聚焦关联控件。
 */
import * as React from "react"
import { Label as LabelPrimitive } from "radix-ui"

import { cn } from "@/shared/lib/utils"

/**
 * 通用表单标签。
 *
 * 组件保留 Radix Label 的关联能力，只补充项目统一样式；业务字段的含义和
 * 错误说明由页面或表单组件负责维护。
 */
function Label({
  className,
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }
