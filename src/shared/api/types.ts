/**
 * 前端 HTTP 类型定义。
 *
 * 该文件集中描述后端统一响应、分页响应和标准化错误，避免业务页面直接依赖
 * `ofetch` 的异常结构。后续后端响应格式变化时，只需要调整请求层。
 */
export type CommonResult<T> = {
  /**
   * 后端业务状态码，0 表示成功。
   */
  code: number
  /**
   * 后端返回的业务数据。
   */
  data: T
  /**
   * 后端错误或提示文案。
   */
  msg?: string
}

/**
 * 后端分页结果。
 *
 * 当前后端分页字段为 `list` 和 `total`，前端页面只依赖这两个字段渲染列表
 * 与分页摘要。
 */
export type PageResult<T> = {
  /**
   * 当前页数据列表。
   */
  list: T[]
  /**
   * 满足查询条件的数据总数。
   */
  total: number
}

/**
 * 通用分页请求参数。
 *
 * 后端使用 `pageNo` 和 `pageSize`，不要在前端改成 `page` 或 `limit`。
 */
export type PageParam = {
  /**
   * 当前页码，从 1 开始。
   */
  pageNo: number
  /**
   * 每页数据量。
   */
  pageSize: number
}

/**
 * 标准化 API 错误。
 *
 * 页面层只需要读取 `message` 和可选 `status`，不直接读取底层响应对象。
 */
export class ApiError extends Error {
  /**
   * HTTP 状态码，用于区分网络层失败和业务层失败。
   */
  readonly status?: number

  /**
   * 后端业务错误码，用于展示或后续做精细化处理。
   */
  readonly code?: number

  /**
   * 创建标准化 API 错误。
   */
  constructor(message: string, options: { status?: number; code?: number } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
  }
}
