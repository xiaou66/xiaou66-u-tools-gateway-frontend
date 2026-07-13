/**
 * 控制台认证 API。
 *
 * 该文件只映射后端真实认证端点，不维护 Token 或组件状态；认证生命周期由
 * `AuthProvider` 统一编排。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { AuthIdentity, ChangePasswordRequest, LoginRequest } from '../types'

const AUTH_API_PREFIX = '/admin/system/auth'

/** 使用用户名密码建立控制台登录态。 */
export function login(request: LoginRequest): Promise<AuthIdentity> {
  return apiPost(`${AUTH_API_PREFIX}/login`, request)
}

/** 注销当前控制台客户端 Token。 */
export function logout(): Promise<boolean> {
  return apiPost(`${AUTH_API_PREFIX}/logout`)
}

/** 读取当前数据库身份与实时权限。 */
export function getCurrentIdentity(): Promise<AuthIdentity> {
  return apiGet(`${AUTH_API_PREFIX}/me`)
}

/** 验证当前密码并修改本人密码。 */
export function changePassword(request: ChangePasswordRequest): Promise<boolean> {
  return apiPut(`${AUTH_API_PREFIX}/change-password`, request)
}
