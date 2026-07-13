/**
 * 控制台 Token 本地存储边界。
 *
 * 该文件是浏览器持久化的唯一入口，业务页面和路由不得直接操作
 * `localStorage`，避免认证状态与请求头中的 Token 不一致。
 */
const TOKEN_STORAGE_KEY = 'ai_gateway_token'

/**
 * 读取当前访问 token。
 */
export function getToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY)
}

/**
 * 写入当前访问 token。
 */
export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

/**
 * 清理当前访问 token。
 */
export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
}
