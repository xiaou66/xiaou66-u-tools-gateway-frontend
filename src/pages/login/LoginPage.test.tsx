/**
 * 真实登录页面测试。
 *
 * 该文件固定凭据提交、统一失败、强制改密和权限默认落点，确保登录页面不再
 * 写入开发 Token 或使用固定业务页面。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/types'
import { useAuth } from '@/features/auth/useAuth'
import { LoginPage } from './LoginPage'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))

const mockedUseAuth = vi.mocked(useAuth)
const login = vi.fn()

/** 显示当前路径，便于从用户可见路由结果验证跳转。 */
function LocationProbe() {
  const location = useLocation()
  return <p>当前路径：{location.pathname}</p>
}

/** 构造登录成功身份。 */
function identity(overrides: Record<string, unknown> = {}) {
  return {
    token: 'server-token',
    user: { id: 7, username: 'operator', displayName: '操作员' },
    roles: ['config_admin'],
    permissions: ['ai:project:read'],
    mustChangePassword: false,
    ...overrides,
  }
}

/** 在可观察跳转结果的内存路由中渲染登录页。 */
function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** 填写合法凭据并提交。 */
async function submitLogin() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('用户名'), 'operator')
  await user.type(screen.getByLabelText('密码'), 'password-123')
  await user.click(screen.getByRole('button', { name: '登录' }))
}

describe('LoginPage', () => {
  beforeEach(() => {
    login.mockReset()
    login.mockResolvedValue(identity())
    mockedUseAuth.mockReturnValue({
      status: 'anonymous',
      identity: null,
      error: null,
      lastAccessiblePath: null,
      login,
      logout: vi.fn(),
      changePassword: vi.fn(),
      refresh: vi.fn(),
      hasPermission: vi.fn(),
      rememberAccessiblePath: vi.fn(),
    })
  })

  /** 正常用户进入导航顺序中的第一个有权限页面。 */
  it('调用真实认证并进入第一个有权限页面', async () => {
    renderLogin()
    await submitLogin()

    expect(login).toHaveBeenCalledWith({ username: 'operator', password: 'password-123' })
    expect(await screen.findByText('当前路径：/console/projects')).toBeInTheDocument()
  })

  /** 首次或重置密码用户不得短暂进入任何业务页。 */
  it('强制改密用户只进入修改密码页', async () => {
    login.mockResolvedValue(identity({ mustChangePassword: true }))
    renderLogin()
    await submitLogin()

    expect(await screen.findByText('当前路径：/change-password')).toBeInTheDocument()
  })

  /** 无角色用户仍可进入本人 MCP Token 自助页面。 */
  it('无权限用户进入 MCP Token 页面', async () => {
    login.mockResolvedValue(identity({ roles: [], permissions: [] }))
    renderLogin()
    await submitLogin()

    expect(await screen.findByText('当前路径：/console/mcp-tokens')).toBeInTheDocument()
  })

  /** 登录失败统一使用后端认证文案，不暴露内部账号状态。 */
  it('展示统一登录失败信息', async () => {
    login.mockRejectedValue(new ApiError('用户名或密码错误', { code: 401 }))
    renderLogin()
    await submitLogin()

    expect(await screen.findByText('用户名或密码错误')).toBeInTheDocument()
  })

  /** 登录密码输入边界与系统密码策略保持 8 到 32 个字符。 */
  it('拒绝不足 8 个字符的密码', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.type(screen.getByLabelText('用户名'), 'operator')
    await user.type(screen.getByLabelText('密码'), '1234567')
    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(screen.getByText('密码长度需为 8-32 位。')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })
})
