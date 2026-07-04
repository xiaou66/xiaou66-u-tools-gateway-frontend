/**
 * Sonner 全局提示组件。
 *
 * 该文件承接 shadcn 的 Sonner 封装，适用于短生命周期的操作反馈。
 * 页面只触发 toast，不在局部重复挂载提示容器，避免多页面提示行为分裂。
 */
import type { CSSProperties } from 'react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

/**
 * 渲染全局 toast 容器。
 *
 * 当前项目没有独立主题 Provider，因此使用系统主题并通过语义 CSS 变量对齐
 * shadcn 视觉令牌；默认顶部居中展示，避免右下角提示被忽略。
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      position="top-center"
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'cn-toast',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
