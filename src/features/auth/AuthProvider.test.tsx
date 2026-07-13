/**
 * 集中认证状态测试。
 *
 * 该文件只通过 `useAuth` 的公开行为验证会话恢复、刷新和认证操作，避免测试
 * Provider 内部实现细节。
 */
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_PERMISSION_REFRESH_EVENT, AUTH_UNAUTHORIZED_EVENT } from '@/shared/api/http'
import { clearToken, getToken, setToken } from '@/shared/api/token'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './useAuth'
import { changePassword, getCurrentIdentity, login, logout } from './api/auth'

vi.mock('./api/auth', () => ({
  changePassword: vi.fn(),
  getCurrentIdentity: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

const mockedChangePassword = vi.mocked(changePassword)
const mockedGetCurrentIdentity = vi.mocked(getCurrentIdentity)
const mockedLogin = vi.mocked(login)
const mockedLogout = vi.mocked(logout)

/** 构造后端认证响应，测试只按公开契约覆盖必要差异。 */
function identity(overrides: Record<string, unknown> = {}) {
  return {
    token: null,
    user: { id: 7, username: 'operator', displayName: '操作员' },
    roles: ['config_admin'],
    permissions: ['ai:project:read'],
    mustChangePassword: false,
    ...overrides,
  }
}

/** 暴露认证上下文的用户可观察状态与操作。 */
function AuthConsumer() {
  const auth = useAuth()

  return (
    <div>
      <p>状态：{auth.status}</p>
      <p>用户：{auth.identity?.user.displayName ?? '无'}</p>
      <p>强制改密：{String(auth.identity?.mustChangePassword ?? false)}</p>
      <p>上一页：{auth.lastAccessiblePath ?? '无'}</p>
      <button type="button" onClick={() => auth.login({ username: 'operator', password: 'password-123' })}>
        登录
      </button>
      <button type="button" onClick={() => auth.logout()}>退出</button>
      <button
        type="button"
        onClick={() => auth.changePassword({ currentPassword: 'password-123', newPassword: 'new-password-456' })}
      >
        修改密码
      </button>
      <button type="button" onClick={() => auth.rememberAccessiblePath('/console/projects')}>记录页面</button>
    </div>
  )
}

/** 在真实 Provider 下渲染公开 Hook 消费者。 */
function renderAuth() {
  return render(
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>,
  )
}

/** 创建可由测试精确结束的异步身份请求。 */
function deferredIdentity() {
  let resolve!: (value: ReturnType<typeof identity>) => void
  const promise = new Promise<ReturnType<typeof identity>>((finish) => {
    resolve = finish
  })
  return { promise, resolve }
}

describe('AuthProvider', () => {
  beforeEach(() => {
    window.localStorage.clear()
    mockedChangePassword.mockResolvedValue(true)
    mockedGetCurrentIdentity.mockResolvedValue(identity())
    mockedLogin.mockResolvedValue(identity({ token: 'server-token' }))
    mockedLogout.mockResolvedValue(true)
  })

  /** 匿名入口不能发起无意义的 me 请求。 */
  it('无 token 时直接进入匿名状态', () => {
    renderAuth()

    expect(screen.getByText('状态：anonymous')).toBeInTheDocument()
    expect(mockedGetCurrentIdentity).not.toHaveBeenCalled()
  })

  /** 登录结果是本地 Token 与内存身份的唯一写入来源。 */
  it('真实登录成功后保存服务端 token 和身份', async () => {
    const user = userEvent.setup()
    renderAuth()

    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(mockedLogin).toHaveBeenCalledWith({ username: 'operator', password: 'password-123' })
    expect(getToken()).toBe('server-token')
    expect(screen.getByText('状态：authenticated')).toBeInTheDocument()
    expect(screen.getByText('用户：操作员')).toBeInTheDocument()
  })

  /** 刷新、重新聚焦和权限拒绝都必须读取服务端实时身份。 */
  it('恢复身份并在窗口 focus 与 403 事件后刷新', async () => {
    setToken('stored-token')
    renderAuth()
    await screen.findByText('状态：authenticated')

    window.dispatchEvent(new Event('focus'))
    await waitFor(() => expect(mockedGetCurrentIdentity).toHaveBeenCalledTimes(2))

    window.dispatchEvent(new Event(AUTH_PERMISSION_REFRESH_EVENT))
    await waitFor(() => expect(mockedGetCurrentIdentity).toHaveBeenCalledTimes(3))
  })

  /** 退出必须先完成服务端注销，成功后再清理浏览器身份。 */
  it('服务端退出成功后清理 token 和身份', async () => {
    const user = userEvent.setup()
    setToken('stored-token')
    renderAuth()
    await screen.findByText('状态：authenticated')

    await user.click(screen.getByRole('button', { name: '退出' }))

    expect(mockedLogout).toHaveBeenCalledOnce()
    expect(getToken()).toBeNull()
    expect(screen.getByText('状态：anonymous')).toBeInTheDocument()
  })

  /** 改密成功后重读 me，避免客户端自行猜测强制改密状态。 */
  it('修改密码成功后刷新身份并解除强制改密', async () => {
    const user = userEvent.setup()
    setToken('stored-token')
    mockedGetCurrentIdentity
      .mockResolvedValueOnce(identity({ mustChangePassword: true }))
      .mockResolvedValueOnce(identity({ mustChangePassword: false }))
    renderAuth()
    await screen.findByText('强制改密：true')

    await user.click(screen.getByRole('button', { name: '修改密码' }))

    expect(mockedChangePassword).toHaveBeenCalledWith({
      currentPassword: 'password-123',
      newPassword: 'new-password-456',
    })
    expect(await screen.findByText('强制改密：false')).toBeInTheDocument()
  })

  /** 403 返回目标只记录已经通过权限守卫的业务页面。 */
  it('记录最近一次有权限页面', async () => {
    const user = userEvent.setup()
    renderAuth()

    await user.click(screen.getByRole('button', { name: '记录页面' }))

    expect(screen.getByText('上一页：/console/projects')).toBeInTheDocument()
  })

  /** 退出后到达的旧 me 响应不能复活已清理会话。 */
  it('忽略服务端退出后才返回的身份刷新', async () => {
    const user = userEvent.setup()
    const pending = deferredIdentity()
    setToken('stored-token')
    renderAuth()
    await screen.findByText('状态：authenticated')
    mockedGetCurrentIdentity.mockReturnValueOnce(pending.promise)
    window.dispatchEvent(new Event('focus'))
    await waitFor(() => expect(mockedGetCurrentIdentity).toHaveBeenCalledTimes(2))

    await user.click(screen.getByRole('button', { name: '退出' }))
    await act(async () => pending.resolve(identity()))

    expect(screen.getByText('状态：anonymous')).toBeInTheDocument()
    expect(screen.getByText('用户：无')).toBeInTheDocument()
  })

  /** 业务 401 清理 Token 后，已经在途的 me 响应同样无效。 */
  it('忽略会话失效后才返回的身份刷新', async () => {
    const pending = deferredIdentity()
    setToken('stored-token')
    renderAuth()
    await screen.findByText('状态：authenticated')
    mockedGetCurrentIdentity.mockReturnValueOnce(pending.promise)
    window.dispatchEvent(new Event(AUTH_PERMISSION_REFRESH_EVENT))
    await waitFor(() => expect(mockedGetCurrentIdentity).toHaveBeenCalledTimes(2))

    clearToken()
    window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT))
    await act(async () => pending.resolve(identity()))

    expect(screen.getByText('状态：anonymous')).toBeInTheDocument()
    expect(screen.getByText('用户：无')).toBeInTheDocument()
  })
})
