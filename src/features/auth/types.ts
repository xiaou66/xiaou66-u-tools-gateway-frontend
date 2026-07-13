/**
 * 控制台认证领域类型。
 *
 * 该文件与后端认证 VO 保持一一对应，供 API、Provider 和路由共同使用，
 * 避免页面自行拼装或猜测身份字段。
 */

/** 当前控制台用户的非敏感摘要。 */
export type AuthUser = {
  /** 用户主键。 */
  id: number
  /** 创建后不可修改的用户名。 */
  username: string
  /** 控制台展示名称。 */
  displayName: string
}

/** 登录或 me 返回的完整身份与授权快照。 */
export type AuthIdentity = {
  /** 登录时返回 Token，me 响应中为 null。 */
  token: string | null
  /** 当前用户摘要。 */
  user: AuthUser
  /** 当前启用角色编码集合。 */
  roles: string[]
  /** 当前数据库权限码并集。 */
  permissions: string[]
  /** 是否只能进入首次改密流程。 */
  mustChangePassword: boolean
}

/** 用户名密码登录请求。 */
export type LoginRequest = {
  /** 用户名，后端匹配时忽略大小写。 */
  username: string
  /** 当前登录密码。 */
  password: string
}

/** 个人修改密码请求。 */
export type ChangePasswordRequest = {
  /** 用于二次确认身份的当前密码。 */
  currentPassword: string
  /** 通过后端完整策略校验的新密码。 */
  newPassword: string
}

/** Provider 对外暴露的认证生命周期状态。 */
export type AuthStatus = 'loading' | 'anonymous' | 'authenticated' | 'error'

/** 集中认证上下文公开契约。 */
export type AuthContextValue = {
  /** 当前认证生命周期状态。 */
  status: AuthStatus
  /** 已认证身份；匿名、加载和错误状态下为空。 */
  identity: AuthIdentity | null
  /** 身份恢复失败时的明确错误。 */
  error: Error | null
  /** 最近一次已通过权限守卫的业务页面。 */
  lastAccessiblePath: string | null
  /** 使用真实凭据建立控制台会话。 */
  login: (request: LoginRequest) => Promise<AuthIdentity>
  /** 注销当前服务端会话并清理本地状态。 */
  logout: () => Promise<void>
  /** 修改本人密码并刷新服务端身份。 */
  changePassword: (request: ChangePasswordRequest) => Promise<void>
  /** 重新读取服务端实时身份与权限。 */
  refresh: () => Promise<void>
  /** 判断当前身份是否拥有指定权限码。 */
  hasPermission: (code: string) => boolean
  /** 记录已经通过权限守卫的业务页面，供 403 返回使用。 */
  rememberAccessiblePath: (path: string) => void
}
