/**
 * 未匹配路由页面。
 *
 * 该页面作为路由兜底结果，避免用户访问未知地址时看到空白页面。
 */
import { Link } from 'react-router'

/**
 * 渲染 404 兜底页面。
 *
 * 返回首页使用 React Router 的 Link，避免整页刷新并保持单页应用导航体验。
 */
export function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold text-foreground">页面不存在</h1>
      <p className="max-w-md text-muted-foreground">
        当前地址没有匹配的页面，请返回首页继续操作。
      </p>
      <Link
        to="/"
        className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
      >
        返回首页
      </Link>
    </main>
  )
}
