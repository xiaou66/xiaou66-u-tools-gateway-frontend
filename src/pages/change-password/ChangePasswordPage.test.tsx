/**
 * 强制修改密码页面测试。
 *
 * 该文件验证前端可确定的密码边界和成功流转；用户名包含关系、新旧密码差异
 * 等完整规则仍由后端安全边界判定。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/features/auth/useAuth'
import { ChangePasswordPage } from './ChangePasswordPage'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))

const mockedUseAuth = vi.mocked(useAuth)
const changePassword = vi.fn()

/** 显示改密后的目标路径。 */
function LocationProbe() {
  return <p>当前路径：{useLocation().pathname}</p>
}

/** 在强制改密路径下渲染页面。 */
function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/change-password']}>
      <Routes>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ChangePasswordPage', () => {
  beforeEach(() => {
    changePassword.mockReset()
    changePassword.mockResolvedValue(undefined)
    mockedUseAuth.mockReturnValue({
      status: 'authenticated',
      identity: {
        token: null,
        user: { id: 7, username: 'operator', displayName: '操作员' },
        roles: [],
        permissions: [],
        mustChangePassword: true,
      },
      error: null,
      lastAccessiblePath: null,
      login: vi.fn(),
      logout: vi.fn(),
      changePassword,
      refresh: vi.fn(),
      hasPermission: vi.fn(),
      rememberAccessiblePath: vi.fn(),
    })
  })

  /** 改密成功后无角色用户进入基础自助页面。 */
  it('提交真实改密请求后进入首个可访问页面', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByLabelText('当前密码'), 'password-123')
    await user.type(screen.getByLabelText('新密码'), 'new-password-456')
    await user.click(screen.getByRole('button', { name: '修改密码' }))

    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'password-123',
      newPassword: 'new-password-456',
    })
    expect(await screen.findByText('当前路径：/console/mcp-tokens')).toBeInTheDocument()
  })

  /** 新密码长度属于客户端可明确拦截的协议边界。 */
  it('拒绝超过 32 个字符的新密码', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByLabelText('当前密码'), 'password-123')
    await user.type(screen.getByLabelText('新密码'), 'a'.repeat(33))
    await user.click(screen.getByRole('button', { name: '修改密码' }))

    expect(screen.getByText('新密码长度需为 8-32 位。')).toBeInTheDocument()
    expect(changePassword).not.toHaveBeenCalled()
  })
})
