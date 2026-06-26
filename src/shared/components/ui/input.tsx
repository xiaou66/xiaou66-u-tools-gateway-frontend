/**
 * shadcn 输入框组件。
 *
 * 该文件承载项目通用输入控件的样式基线，适用于表单字段、搜索框等需要
 * 原生 input 语义的场景。组件保持轻量封装，便于业务页面继续使用标准
 * HTML 属性和可访问性属性。
 */
import * as React from "react"

import { cn } from "@/shared/lib/utils"

/**
 * 通用输入框。
 *
 * 组件只统一视觉样式和状态样式，不内置业务校验，调用方需要根据具体表单
 * 场景提供 `aria-invalid`、`aria-describedby` 等语义属性。
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
