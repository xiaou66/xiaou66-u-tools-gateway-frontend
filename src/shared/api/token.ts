/**
 * 前端开发态 token 存储。
 *
 * 第一版没有真实认证服务，仍然通过统一 token 边界验证请求 header 注入、
 * 路由守卫和退出流程。真实登录接入时应复用这些函数，不让业务页面直接
 * 操作 localStorage。
 */
const TOKEN_STORAGE_KEY = 'ai_gateway_token'

/**
 * 本地开发登录使用的测试 Token。
 *
 * 后端 dev-test-token 机制解析 test1 为 userId=1，前端假登录必须写入同一
 * 约定值，否则页面路由已放行但后端 StpUtil 仍会判定未登录。
 */
export const DEV_LOGIN_TOKEN = 'test1'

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

/**
 * 判断当前是否存在登录态。
 */
export function hasToken(): boolean {
  return Boolean(getToken())
}
