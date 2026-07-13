/**
 * 控制台集中认证状态 Provider。
 *
 * 该文件统一负责 Token 生命周期、身份恢复、实时权限刷新和认证操作，适用于
 * 根应用装配；业务页面只能通过 `useAuth` 消费，不能直接操作持久化状态。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AUTH_PERMISSION_REFRESH_EVENT, AUTH_UNAUTHORIZED_EVENT } from '@/shared/api/http'
import { clearToken, getToken, setToken } from '@/shared/api/token'
import { changePassword as changePasswordRequest, getCurrentIdentity, login as loginRequest, logout as logoutRequest } from './api/auth'
import { hasPermissionCode } from './permissions'
import type { AuthContextValue, AuthIdentity, AuthStatus, ChangePasswordRequest, LoginRequest } from './types'
import { AuthContext } from './AuthContext'

/** Provider 子树参数。 */
type AuthProviderProps = {
  /** 需要共享认证状态的应用子树。 */
  children: ReactNode
}

/** 将未知异常转换为页面可展示的 Error。 */
function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error('认证服务请求失败')
}

/**
 * 提供控制台唯一认证状态。
 *
 * 只有存在本地 Token 时才恢复身份；窗口重新聚焦和统一 403 事件均重新读取
 * `me`，确保菜单与路由使用服务端实时权限。
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [identity, setIdentity] = useState<AuthIdentity | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() => (getToken() ? 'loading' : 'anonymous'))
  const [error, setError] = useState<Error | null>(null)
  const [lastAccessiblePath, setLastAccessiblePath] = useState<string | null>(null)
  const refreshVersion = useRef(0)

  const refresh = useCallback(async () => {
    const requestVersion = ++refreshVersion.current
    const requestToken = getToken()
    if (!requestToken) {
      setIdentity(null)
      setStatus('anonymous')
      setError(null)
      setLastAccessiblePath(null)
      return
    }

    try {
      const currentIdentity = await getCurrentIdentity()
      if (refreshVersion.current !== requestVersion || getToken() !== requestToken) {
        return
      }
      setIdentity(currentIdentity)
      setStatus('authenticated')
      setError(null)
    } catch (refreshError) {
      if (refreshVersion.current !== requestVersion || getToken() !== requestToken) {
        return
      }
      setIdentity(null)
      setStatus(getToken() ? 'error' : 'anonymous')
      setError(getToken() ? toError(refreshError) : null)
    }
  }, [])

  useEffect(() => {
    const handleRefresh = () => {
      void refresh()
    }
    const handleUnauthorized = () => {
      refreshVersion.current += 1
      setIdentity(null)
      setStatus('anonymous')
      setError(null)
      setLastAccessiblePath(null)
    }

    void refresh()
    window.addEventListener('focus', handleRefresh)
    window.addEventListener(AUTH_PERMISSION_REFRESH_EVENT, handleRefresh)
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      window.removeEventListener('focus', handleRefresh)
      window.removeEventListener(AUTH_PERMISSION_REFRESH_EVENT, handleRefresh)
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [refresh])

  const login = useCallback(async (request: LoginRequest) => {
    refreshVersion.current += 1
    const nextIdentity = await loginRequest(request)
    if (!nextIdentity.token) {
      throw new Error('登录响应缺少 Token')
    }

    setToken(nextIdentity.token)
    setIdentity(nextIdentity)
    setStatus('authenticated')
    setError(null)
    setLastAccessiblePath(null)
    return nextIdentity
  }, [])

  const logout = useCallback(async () => {
    refreshVersion.current += 1
    await logoutRequest()
    clearToken()
    setIdentity(null)
    setStatus('anonymous')
    setError(null)
    setLastAccessiblePath(null)
  }, [])

  const changePassword = useCallback(async (request: ChangePasswordRequest) => {
    await changePasswordRequest(request)
    await refresh()
  }, [refresh])

  const hasPermission = useCallback((code: string) => {
    return Boolean(identity && hasPermissionCode(identity.permissions, code))
  }, [identity])

  /** 只由通过认证与授权守卫的路由调用。 */
  const rememberAccessiblePath = useCallback((path: string) => {
    setLastAccessiblePath(path)
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    status,
    identity,
    error,
    lastAccessiblePath,
    login,
    logout,
    changePassword,
    refresh,
    hasPermission,
    rememberAccessiblePath,
  }), [changePassword, error, hasPermission, identity, lastAccessiblePath, login, logout, refresh, rememberAccessiblePath, status])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
