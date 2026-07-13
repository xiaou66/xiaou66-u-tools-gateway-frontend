/**
 * 应用认证与权限路由守卫。
 *
 * 该文件按认证、强制改密、页面权限三个层次组合状态机，避免每个页面重复
 * 判断，并确保强制改密优先于任何业务权限。
 */
import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { firstAccessiblePath } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import type { PermissionCode } from '@/features/auth/permissions'
import { ForbiddenPage } from '@/pages/forbidden/ForbiddenPage'

/** 路由守卫子树参数。 */
type GuardProps = {
  /** 状态允许时渲染的页面或布局。 */
  children: ReactNode
}

/** 权限路由参数。 */
type PermissionRouteProps = GuardProps & {
  /** 页面所需权限；null 表示登录用户基础自助页面。 */
  permission: PermissionCode | null
}

/** 渲染身份恢复期间的稳定占位。 */
function AuthLoading() {
  return <main className="flex min-h-svh items-center justify-center text-muted-foreground">正在验证登录状态...</main>
}

/** 显式展示身份恢复失败，不将网络错误静默降级为匿名。 */
function AuthFailure({ message }: { message: string }) {
  return <main className="flex min-h-svh items-center justify-center text-destructive" role="alert">{message}</main>
}

/** 处理 Provider 加载与错误状态，返回 null 表示可以继续判定。 */
function authStatusElement(status: ReturnType<typeof useAuth>['status'], error: Error | null): ReactNode | null {
  if (status === 'loading') {
    return <AuthLoading />
  }
  if (status === 'error') {
    return <AuthFailure message={error?.message ?? '认证状态加载失败'} />
  }
  return null
}

/** 登录页守卫：已认证用户按强制改密与权限默认落点离开登录页。 */
export function LoginRoute({ children }: GuardProps) {
  const auth = useAuth()
  const statusElement = authStatusElement(auth.status, auth.error)
  if (statusElement) {
    return statusElement
  }
  if (auth.status === 'anonymous' || !auth.identity) {
    return children
  }
  const path = auth.identity.mustChangePassword
    ? '/change-password'
    : firstAccessiblePath(auth.identity.permissions)
  return <Navigate to={path} replace />
}

/** 改密页守卫：仅允许处于强制改密状态的已认证用户进入。 */
export function ChangePasswordRoute({ children }: GuardProps) {
  const auth = useAuth()
  const statusElement = authStatusElement(auth.status, auth.error)
  if (statusElement) {
    return statusElement
  }
  if (auth.status === 'anonymous' || !auth.identity) {
    return <Navigate to="/login" replace />
  }
  if (!auth.identity.mustChangePassword) {
    return <Navigate to={firstAccessiblePath(auth.identity.permissions)} replace />
  }
  return children
}

/** 控制台守卫：匿名和强制改密状态均不能渲染业务布局。 */
export function ConsoleRoute({ children }: GuardProps) {
  const auth = useAuth()
  const statusElement = authStatusElement(auth.status, auth.error)
  if (statusElement) {
    return statusElement
  }
  if (auth.status === 'anonymous' || !auth.identity) {
    return <Navigate to="/login" replace />
  }
  if (auth.identity.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }
  return children
}

/** 通配页面边界：强制改密用户即使访问未知 URL 也只能进入改密页。 */
export function ForcePasswordRoute({ children }: GuardProps) {
  const auth = useAuth()
  const statusElement = authStatusElement(auth.status, auth.error)
  if (statusElement) {
    return statusElement
  }
  if (auth.status === 'authenticated' && auth.identity?.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }
  return children
}

/** 页面权限守卫：拒绝时保留当前 URL 并渲染独立 403 页面。 */
export function PermissionRoute({ children, permission }: PermissionRouteProps) {
  const auth = useAuth()
  const location = useLocation()
  const allowed = permission === null || auth.hasPermission(permission)

  useEffect(() => {
    if (allowed) {
      auth.rememberAccessiblePath(location.pathname)
    }
  }, [allowed, auth, location.pathname])

  return allowed ? children : <ForbiddenPage />
}

/** 已认证根路由与控制台索引使用统一权限默认落点。 */
export function DefaultAuthenticatedRoute() {
  const auth = useAuth()
  const statusElement = authStatusElement(auth.status, auth.error)
  if (statusElement) {
    return statusElement
  }
  if (auth.status === 'anonymous' || !auth.identity) {
    return <Navigate to="/login" replace />
  }
  if (auth.identity.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }
  return <Navigate to={firstAccessiblePath(auth.identity.permissions)} replace />
}
