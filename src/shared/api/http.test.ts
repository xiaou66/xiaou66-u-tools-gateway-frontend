/**
 * 统一 HTTP 响应处理测试。
 *
 * 该文件通过真实请求封装验证 HTTP 200 内的认证业务码，确保会话失效与
 * 权限变化不会被误当成普通业务错误。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiGet, AUTH_PERMISSION_REFRESH_EVENT, AUTH_UNAUTHORIZED_EVENT } from '@/shared/api/http'
import { getToken, setToken } from '@/shared/api/token'

/** 创建符合后端统一响应结构的 Fetch 响应。 */
function commonResultResponse(code: number, msg: string): Response {
  return new Response(JSON.stringify({ code, data: null, msg }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('统一 HTTP 认证业务码', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/console/projects')
  })

  /** 会话失效必须清除浏览器凭证并立即离开受保护页面。 */
  it('业务 code 401 时清理 token 并跳转登录页', async () => {
    setToken('console-token')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(commonResultResponse(401, '登录状态已失效')))
    const onUnauthorized = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized)

    await expect(apiGet('/admin/system/auth/me')).rejects.toMatchObject({ code: 401 })

    expect(getToken()).toBeNull()
    expect(window.location.pathname).toBe('/login')
    expect(onUnauthorized).toHaveBeenCalledOnce()
    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized)
  })

  /** 权限不足不等于退出，调用方仍需保留会话并同步最新权限。 */
  it('业务 code 403 时保留 token 并广播权限刷新', async () => {
    setToken('console-token')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(commonResultResponse(403, '无权执行此操作')))
    const onRefresh = vi.fn()
    window.addEventListener(AUTH_PERMISSION_REFRESH_EVENT, onRefresh)

    await expect(apiGet('/admin/ai/projects/page')).rejects.toMatchObject({ code: 403 })

    expect(getToken()).toBe('console-token')
    expect(onRefresh).toHaveBeenCalledOnce()
    window.removeEventListener(AUTH_PERMISSION_REFRESH_EVENT, onRefresh)
  })
})
