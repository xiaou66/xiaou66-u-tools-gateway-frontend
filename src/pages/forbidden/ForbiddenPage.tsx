/**
 * 控制台独立无权限页面。
 *
 * 该页面用于手动访问无权 URL 的明确反馈；返回动作只选择当前仍有权限的
 * 历史页面，否则按导航优先级回退，防止再次进入 403 循环。
 */
import { ShieldX } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { firstAccessiblePath, hasPermissionCode, permissionForPath } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/shared/components/ui/button'

/** 判断历史页面在最新权限快照下是否仍可访问。 */
function canReturnTo(path: string | null, currentPath: string, permissions: readonly string[]): path is string {
  if (!path || path === currentPath) {
    return false
  }
  const permission = permissionForPath(path)
  return permission === null || Boolean(permission && hasPermissionCode(permissions, permission))
}

/** 渲染明确的 403 页面和无循环返回动作。 */
export function ForbiddenPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { identity, lastAccessiblePath } = useAuth()
  const permissions = identity?.permissions ?? []

  const handleReturn = () => {
    const target = canReturnTo(lastAccessiblePath, location.pathname, permissions)
      ? lastAccessiblePath
      : firstAccessiblePath(permissions)
    navigate(target, { replace: true })
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6 text-foreground">
      <section className="flex max-w-md flex-col items-center gap-4 text-center" aria-labelledby="forbidden-title">
        <ShieldX className="size-10 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium text-muted-foreground">403</p>
        <h1 id="forbidden-title" className="text-2xl font-semibold">无权访问</h1>
        <p className="text-sm leading-6 text-muted-foreground">当前账号没有访问此页面的权限。</p>
        <Button type="button" onClick={handleReturn}>返回可访问页面</Button>
      </section>
    </main>
  )
}
