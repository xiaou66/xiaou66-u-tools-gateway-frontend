/**
 * 控制台权限码与页面访问声明。
 *
 * 该文件集中维护前后端共享的稳定权限码，并按 PRD 导航顺序声明当前已实现
 * 页面；登录默认页、路由守卫和后续导航过滤必须复用这里的同一份事实。
 */

/** 后端预置权限码，属性名只服务前端可读性，属性值必须保持协议稳定。 */
export const PERMISSIONS = {
  /** 查看用户。 */
  SYSTEM_USER_READ: 'system:user:read',
  /** 读取用户下拉选项。 */
  SYSTEM_USER_READ_OPTIONS: 'system:user:read-options',
  /** 创建用户。 */
  SYSTEM_USER_CREATE: 'system:user:create',
  /** 更新用户资料。 */
  SYSTEM_USER_UPDATE: 'system:user:update',
  /** 更新用户状态。 */
  SYSTEM_USER_UPDATE_STATUS: 'system:user:update-status',
  /** 重置用户密码。 */
  SYSTEM_USER_RESET_PASSWORD: 'system:user:reset-password',
  /** 分配用户角色。 */
  SYSTEM_USER_ASSIGN_ROLE: 'system:user:assign-role',
  /** 查看角色。 */
  SYSTEM_ROLE_READ: 'system:role:read',
  /** 创建角色。 */
  SYSTEM_ROLE_CREATE: 'system:role:create',
  /** 更新角色。 */
  SYSTEM_ROLE_UPDATE: 'system:role:update',
  /** 更新角色状态。 */
  SYSTEM_ROLE_UPDATE_STATUS: 'system:role:update-status',
  /** 删除角色。 */
  SYSTEM_ROLE_DELETE: 'system:role:delete',
  /** 分配角色权限。 */
  SYSTEM_ROLE_ASSIGN_PERMISSION: 'system:role:assign-permission',
  /** 查看权限目录。 */
  SYSTEM_PERMISSION_READ: 'system:permission:read',
  /** 查看系统审计。 */
  SYSTEM_AUDIT_READ: 'system:audit:read',
  /** 清空系统审计。 */
  SYSTEM_AUDIT_CLEAR: 'system:audit:clear',
  /** 查看运行概览。 */
  AI_DASHBOARD_READ: 'ai:dashboard:read',
  /** 查看 MCP 审计。 */
  AI_AUDIT_READ: 'ai:audit:read',
  /** 查看项目。 */
  AI_PROJECT_READ: 'ai:project:read',
  /** 创建项目。 */
  AI_PROJECT_CREATE: 'ai:project:create',
  /** 更新项目。 */
  AI_PROJECT_UPDATE: 'ai:project:update',
  /** 更新项目状态。 */
  AI_PROJECT_UPDATE_STATUS: 'ai:project:update-status',
  /** 配置项目场景关系。 */
  AI_PROJECT_ASSIGN_SCENARIO: 'ai:project:assign-scenario',
  /** 查看场景。 */
  AI_SCENARIO_READ: 'ai:scenario:read',
  /** 创建场景。 */
  AI_SCENARIO_CREATE: 'ai:scenario:create',
  /** 更新场景。 */
  AI_SCENARIO_UPDATE: 'ai:scenario:update',
  /** 更新场景状态。 */
  AI_SCENARIO_UPDATE_STATUS: 'ai:scenario:update-status',
  /** 配置场景能力关系。 */
  AI_SCENARIO_ASSIGN_CAPABILITY: 'ai:scenario:assign-capability',
  /** 查看技能。 */
  AI_SKILL_READ: 'ai:skill:read',
  /** 导入技能。 */
  AI_SKILL_IMPORT: 'ai:skill:import',
  /** 编辑技能。 */
  AI_SKILL_EDIT: 'ai:skill:edit',
  /** 检查技能更新。 */
  AI_SKILL_CHECK_UPDATE: 'ai:skill:check-update',
  /** 应用技能更新。 */
  AI_SKILL_APPLY_UPDATE: 'ai:skill:apply-update',
  /** 发布技能。 */
  AI_SKILL_PUBLISH: 'ai:skill:publish',
  /** 回滚技能。 */
  AI_SKILL_ROLLBACK: 'ai:skill:rollback',
  /** 查看能力。 */
  AI_CAPABILITY_READ: 'ai:capability:read',
  /** 创建能力。 */
  AI_CAPABILITY_CREATE: 'ai:capability:create',
  /** 更新能力。 */
  AI_CAPABILITY_UPDATE: 'ai:capability:update',
  /** 更新能力状态。 */
  AI_CAPABILITY_UPDATE_STATUS: 'ai:capability:update-status',
  /** 配置能力资源关系。 */
  AI_CAPABILITY_ASSIGN_RESOURCE: 'ai:capability:assign-resource',
  /** 查看 MCP Server。 */
  AI_MCP_SERVER_READ: 'ai:mcp-server:read',
  /** 创建 MCP Server。 */
  AI_MCP_SERVER_CREATE: 'ai:mcp-server:create',
  /** 更新 MCP Server。 */
  AI_MCP_SERVER_UPDATE: 'ai:mcp-server:update',
  /** 更新 MCP Server 状态。 */
  AI_MCP_SERVER_UPDATE_STATUS: 'ai:mcp-server:update-status',
  /** 同步 MCP 工具。 */
  AI_MCP_SERVER_SYNC: 'ai:mcp-server:sync',
  /** 删除 MCP Server。 */
  AI_MCP_SERVER_DELETE: 'ai:mcp-server:delete',
  /** 管理全部用户 MCP Token。 */
  AI_MCP_TOKEN_MANAGE_ALL: 'ai:mcp-token:manage-all',
  /** 执行上下文调试。 */
  AI_CONTEXT_PREPARE: 'ai:context:prepare',
} as const

/** 前端已知的稳定权限码。 */
export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

/** 控制台页面的路由和权限描述，不包含任何展示层依赖。 */
export type ConsolePageDescriptor<Key extends string = string> = {
  /** 页面稳定标识，供导航和路由附加各自展示实现。 */
  key: Key
  /** 控制台父路由下的相对路径。 */
  segment: string
  /** 页面绝对路径。 */
  path: string
  /** 访问所需权限；null 表示所有已完成改密的登录用户可访问。 */
  permission: PermissionCode | null
}

/** 用相对路径生成完整页面描述，避免 path 与 segment 分别维护。 */
function defineConsolePage<const Key extends string>(key: Key, permission: PermissionCode | null): ConsolePageDescriptor<Key> {
  return { key, segment: key, path: `/console/${key}`, permission }
}

/** 当前已实现页面的 PRD 顺序，是导航、路由和登录落点的页面事实源。 */
export const CONSOLE_PAGES = [
  defineConsolePage('dashboard', PERMISSIONS.AI_DASHBOARD_READ),
  defineConsolePage('audit-logs', PERMISSIONS.AI_AUDIT_READ),
  defineConsolePage('system-audit', PERMISSIONS.SYSTEM_AUDIT_READ),
  defineConsolePage('projects', PERMISSIONS.AI_PROJECT_READ),
  defineConsolePage('scenarios', PERMISSIONS.AI_SCENARIO_READ),
  defineConsolePage('skills', PERMISSIONS.AI_SKILL_READ),
  defineConsolePage('capabilities', PERMISSIONS.AI_CAPABILITY_READ),
  defineConsolePage('mcp-servers', PERMISSIONS.AI_MCP_SERVER_READ),
  defineConsolePage('prepare', PERMISSIONS.AI_CONTEXT_PREPARE),
  defineConsolePage('users', PERMISSIONS.SYSTEM_USER_READ),
  defineConsolePage('roles', PERMISSIONS.SYSTEM_ROLE_READ),
  defineConsolePage('permissions', PERMISSIONS.SYSTEM_PERMISSION_READ),
  defineConsolePage('mcp-tokens', null),
]

/** 控制台页面稳定标识。 */
export type ConsolePageKey = (typeof CONSOLE_PAGES)[number]['key']

/** 按稳定标识读取页面描述，供展示层附加标签和图标。 */
export const CONSOLE_PAGE_BY_KEY = Object.fromEntries(
  CONSOLE_PAGES.map((page) => [page.key, page]),
) as Record<ConsolePageKey, (typeof CONSOLE_PAGES)[number]>

/** 可参与登录默认落点和权限路由判定的页面。 */
export type AccessibleRoute = Pick<ConsolePageDescriptor, 'path' | 'permission'>

/** 登录默认落点使用共享页面描述符的稳定顺序。 */
export const ACCESSIBLE_ROUTES: readonly AccessibleRoute[] = CONSOLE_PAGES.map(({ path, permission }) => ({ path, permission }))

/** 判断权限集合是否包含指定权限，并识别后端超级管理员的 `*` 语义。 */
export function hasPermissionCode(permissions: readonly string[], code: string): boolean {
  return permissions.includes('*') || permissions.includes(code)
}

/** 按导航声明顺序返回首个可访问页面，最终必然返回 MCP Token 页面。 */
export function firstAccessiblePath(permissions: readonly string[]): string {
  const route = ACCESSIBLE_ROUTES.find((item) => {
    return item.permission === null || hasPermissionCode(permissions, item.permission)
  })
  if (!route) {
    throw new Error('权限页面声明缺少登录用户基础页面')
  }
  return route.path
}

/** 读取现有页面的访问权限；未知路径不属于权限路由声明。 */
export function permissionForPath(path: string): PermissionCode | null | undefined {
  return ACCESSIBLE_ROUTES.find((item) => item.path === path)?.permission
}
