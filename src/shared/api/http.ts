/**
 * 统一 HTTP 请求封装。
 *
 * 该文件是前端调用后端的唯一底层入口，负责 baseURL、token 注入、统一响应
 * 解包和认证失败处理。业务模块只能调用这里暴露的简化方法，不能直接使用
 * `fetch` 或 `ofetch`。
 */
import { ofetch, type FetchError } from 'ofetch'
import { clearToken, getToken } from '@/shared/api/token'
import { ApiError, type CommonResult } from '@/shared/api/types'

const SUCCESS_CODE = 0
const UNAUTHORIZED_STATUS = 401
const FORBIDDEN_CODE = 403
const TOKEN_HEADER_NAME = 'token'

/** 权限不足后通知认证状态重新读取服务端权限。 */
export const AUTH_PERMISSION_REFRESH_EVENT = 'auth:permission-refresh'
/** 会话失效后通知认证状态清除内存身份。 */
export const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

const apiFetch = ofetch.create({ baseURL: apiBaseUrl })

/**
 * GET 请求。
 */
export function apiGet<T>(url: string, query?: Record<string, unknown>): Promise<T> {
  return request<T>(url, { method: 'GET', query })
}

/**
 * POST 请求。
 */
export function apiPost<T>(url: string, body?: RequestBody): Promise<T> {
  return request<T>(url, { method: 'POST', body })
}

/**
 * PUT 请求。
 */
export function apiPut<T>(url: string, body?: RequestBody): Promise<T> {
  return request<T>(url, { method: 'PUT', body })
}

/**
 * DELETE 请求。
 *
 * 支持 query 和 body 两种形态，能力资源实时解绑需要通过 body 传递复合主键。
 */
export function apiDelete<T>(url: string, options?: { query?: Record<string, unknown>; body?: RequestBody } | RequestBody): Promise<T> {
  if (!isDeleteOptions(options)) {
    return request<T>(url, { method: 'DELETE', body: options })
  }
  return request<T>(url, {
    method: 'DELETE',
    query: options.query,
    body: options.body,
  })
}

/** 请求体支持浏览器原生 BodyInit、JSON 对象和显式空值。 */
type RequestBody = BodyInit | Record<string, unknown> | null

/** 统一请求可使用的方法、请求体与查询参数。 */
type RequestOptions = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: RequestBody
  query?: Record<string, unknown>
}

/**
 * 判断 DELETE 参数是否显式区分 query 和 body，兼容旧调用直接传 body 的方式。
 */
function isDeleteOptions(options: { query?: Record<string, unknown>; body?: RequestBody } | RequestBody | undefined): options is {
  query?: Record<string, unknown>
  body?: RequestBody
} {
  return Boolean(options && typeof options === 'object' && ('query' in options || 'body' in options))
}

/** 执行统一请求，并依据发起时的 Token 快照解包后端 `CommonResult`。 */
async function request<T>(url: string, options: RequestOptions): Promise<T> {
  const requestToken = getToken()
  const headers = createRequestHeaders(requestToken)
  try {
    const result = await apiFetch<CommonResult<T>>(url, {
      ...options,
      headers,
      onResponseError({ response }) {
        if (response.status === UNAUTHORIZED_STATUS) {
          handleUnauthorized(requestToken)
        }
      },
    })
    if (result.code !== SUCCESS_CODE) {
      handleBusinessAuthCode(result.code, requestToken)
      throw new ApiError(result.msg || '请求失败', { code: result.code })
    }
    return result.data
  } catch (error) {
    throw normalizeError(error)
  }
}

/** 使用请求发起时的 Token 构造稳定请求头，匿名请求不写 Token。 */
function createRequestHeaders(requestToken: string | null): Headers {
  const headers = new Headers()
  if (requestToken) {
    headers.set(TOKEN_HEADER_NAME, requestToken)
  }
  return headers
}

/**
 * 处理统一响应中的认证业务码。
 *
 * 401 表示当前会话不可再使用；403 仅表示权限不足，必须保留 Token 并通知
 * 集中认证状态刷新，避免把授权失败错误地升级成退出。
 */
function handleBusinessAuthCode(code: number, requestToken: string | null): void {
  if (code === UNAUTHORIZED_STATUS) {
    handleUnauthorized(requestToken)
    return
  }

  if (code === FORBIDDEN_CODE) {
    window.dispatchEvent(new Event(AUTH_PERMISSION_REFRESH_EVENT))
  }
}

/** 仅当响应仍属于当前会话时清理身份并切换到登录页。 */
function handleUnauthorized(requestToken: string | null): void {
  if (requestToken !== getToken()) {
    return
  }
  clearToken()
  window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT))
  if (window.location.pathname === '/login') {
    return
  }

  window.history.replaceState(null, '', '/login')
  window.dispatchEvent(new PopStateEvent('popstate'))
}

/**
 * 将底层请求异常转换成页面可稳定消费的错误对象。
 */
function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  const fetchError = error as FetchError<CommonResult<unknown>>
  const message = fetchError.data?.msg || fetchError.message || '网络请求失败'
  return new ApiError(message, {
    status: fetchError.response?.status,
    code: fetchError.data?.code,
  })
}
