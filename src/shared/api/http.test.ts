/**
 * 统一 HTTP 响应处理测试。
 *
 * 该文件通过真实请求封装验证 HTTP 200 内的认证业务码，确保会话失效与
 * 权限变化不会被误当成普通业务错误。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiGet, AUTH_PERMISSION_REFRESH_EVENT, AUTH_UNAUTHORIZED_EVENT } from '@/shared/api/http'
import { getToken, setToken } from '@/shared/api/token'

/** 创建符合后端统一响应结构的 Fetch 响应。 */
function commonResultResponse(code: number, msg: string): Response {
  return new Response(JSON.stringify({ code, data: null, msg }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** 创建可精确控制响应到达时点的 Fetch Promise。 */
function deferredResponse() {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((finish) => {
    resolve = finish
  })
  return { promise, resolve }
}

/** 创建物理 HTTP 401，同时保留后端统一错误体。 */
function physicalUnauthorizedResponse(): Response {
  return new Response(JSON.stringify({ code: 401, data: null, msg: '登录状态已失效' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * 断言旧请求的 401 不得影响随后建立的新会话。
 *
 * `requestToken` 为空时模拟登录前发出的匿名请求。
 */
async function expectLateUnauthorizedToPreserveNewToken(response: Response, requestToken?: string) {
  if (requestToken) {
    setToken(requestToken)
  }
  const deferred = deferredResponse()
  const fetchMock = vi.fn().mockReturnValue(deferred.promise)
  vi.stubGlobal('fetch', fetchMock)
  const onUnauthorized = vi.fn()
  window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized)
  const request = apiGet('/admin/system/auth/me')
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())

  setToken('new-console-token')
  deferred.resolve(response)
  await expect(request).rejects.toMatchObject({ code: 401 })

  expect(getToken()).toBe('new-console-token')
  expect(window.location.pathname).toBe('/console/projects')
  expect(onUnauthorized).not.toHaveBeenCalled()
  window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized)
}

describe('统一 HTTP 认证业务码', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/console/projects')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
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

  /** 旧会话的业务 401 不能删除用户随后获得的新 Token。 */
  it('忽略旧 token 请求延迟返回的业务 code 401', async () => {
    await expectLateUnauthorizedToPreserveNewToken(
      commonResultResponse(401, '登录状态已失效'),
      'old-console-token',
    )
  })

  /** 登录前匿名请求的业务 401 不能删除后来登录写入的 Token。 */
  it('忽略无 token 请求延迟返回的业务 code 401', async () => {
    await expectLateUnauthorizedToPreserveNewToken(commonResultResponse(401, '登录状态已失效'))
  })

  /** 旧会话的物理 HTTP 401 不能删除用户随后获得的新 Token。 */
  it('忽略旧 token 请求延迟返回的物理 HTTP 401', async () => {
    await expectLateUnauthorizedToPreserveNewToken(physicalUnauthorizedResponse(), 'old-console-token')
  })

  /** 登录前匿名请求的物理 HTTP 401 不能删除后来登录写入的 Token。 */
  it('忽略无 token 请求延迟返回的物理 HTTP 401', async () => {
    await expectLateUnauthorizedToPreserveNewToken(physicalUnauthorizedResponse())
  })
})
