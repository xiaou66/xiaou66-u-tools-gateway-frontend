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

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

const apiFetch = ofetch.create({
  baseURL: apiBaseUrl,
  onRequest({ options }) {
    const token = getToken()
    if (!token) {
      return
    }

    const headers = new Headers(options.headers)
    headers.set('Authorization', `Bearer ${token}`)
    options.headers = headers
  },
  onResponseError({ response }) {
    if (response.status !== UNAUTHORIZED_STATUS) {
      return
    }

    clearToken()
    if (window.location.pathname !== '/login') {
      window.location.assign('/login')
    }
  },
})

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

/**
 * 执行统一请求并解包后端 `CommonResult`。
 */
type RequestBody = BodyInit | Record<string, unknown> | null

/**
 * 判断 DELETE 参数是否显式区分 query 和 body，兼容旧调用直接传 body 的方式。
 */
function isDeleteOptions(options: { query?: Record<string, unknown>; body?: RequestBody } | RequestBody | undefined): options is {
  query?: Record<string, unknown>
  body?: RequestBody
} {
  return Boolean(options && typeof options === 'object' && ('query' in options || 'body' in options))
}

async function request<T>(
  url: string,
  options: { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: RequestBody; query?: Record<string, unknown> },
): Promise<T> {
  try {
    const result = await apiFetch<CommonResult<T>>(url, options)
    if (result.code !== SUCCESS_CODE) {
      throw new ApiError(result.msg || '请求失败', { code: result.code })
    }
    return result.data
  } catch (error) {
    throw normalizeError(error)
  }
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
