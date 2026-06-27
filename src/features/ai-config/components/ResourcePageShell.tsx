/**
 * 资源管理页面壳层。
 *
 * Project、Scenario、Skill、Capability 页面都使用相同的信息结构：页头说明、
 * 右侧操作区和主体内容区。统一壳层可以让后台配置页保持稳定密度，避免每个
 * 页面自行处理间距和边框。
 */
import type { ReactNode } from 'react'

/**
 * 资源管理页面壳层属性。
 */
export type ResourcePageShellProps = {
  /**
   * 页面标题。
   */
  title: string
  /**
   * 页面说明，帮助管理员理解当前配置对象的边界。
   */
  description: string
  /**
   * 页头右侧操作，例如新建按钮。
   */
  actions?: ReactNode
  /**
   * 页面主体内容。
   */
  children: ReactNode
}

/**
 * 渲染资源管理页面通用壳层。
 */
export function ResourcePageShell({ title, description, actions, children }: ResourcePageShellProps) {
  return (
    <section className="flex min-h-svh flex-col gap-4 p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">{title}</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">{description}</p>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      <div className="rounded-lg border border-border bg-card text-card-foreground">{children}</div>
    </section>
  )
}
