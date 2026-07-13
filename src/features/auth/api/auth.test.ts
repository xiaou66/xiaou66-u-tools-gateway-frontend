/**
 * 认证 API 契约测试。
 *
 * 该文件锁定后端已实现的认证端点和请求方法，防止 Provider 通过错误路径
 * 获得模拟成功结果。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import { changePassword, getCurrentIdentity, login, logout } from './auth'

vi.mock('@/shared/api/http', () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPut: vi.fn(),
}))

describe('认证 API', () => {
  beforeEach(() => {
    vi.mocked(apiGet).mockResolvedValue({})
    vi.mocked(apiPost).mockResolvedValue({})
    vi.mocked(apiPut).mockResolvedValue({})
  })

  /** 登录必须使用后端匿名认证入口。 */
  it('调用真实登录接口', async () => {
    const body = { username: 'operator', password: 'password-123' }
    await login(body)
    expect(apiPost).toHaveBeenCalledWith('/admin/system/auth/login', body)
  })

  /** 身份恢复与退出分别使用 me 和 logout。 */
  it('调用当前用户和退出接口', async () => {
    await getCurrentIdentity()
    await logout()
    expect(apiGet).toHaveBeenCalledWith('/admin/system/auth/me')
    expect(apiPost).toHaveBeenCalledWith('/admin/system/auth/logout')
  })

  /** 修改密码请求字段必须与后端 VO 一致。 */
  it('调用修改密码接口', async () => {
    const body = { currentPassword: 'password-123', newPassword: 'new-password-456' }
    await changePassword(body)
    expect(apiPut).toHaveBeenCalledWith('/admin/system/auth/change-password', body)
  })
})
