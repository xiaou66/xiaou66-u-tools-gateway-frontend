/**
 * 前端权限声明测试。
 *
 * 该文件固定现有业务页面的导航优先级和所有用户可访问的最终落点，避免
 * 登录默认页与路由守卫采用不同规则。
 */
import { describe, expect, it } from 'vitest'
import * as permissionDeclarations from './permissions'
import { ACCESSIBLE_ROUTES, firstAccessiblePath, hasPermissionCode } from './permissions'

describe('权限页面声明', () => {
  /** 默认落点按 PRD 导航顺序选择首个已实现且有权页面。 */
  it('按声明顺序返回第一个有权限页面', () => {
    expect(firstAccessiblePath(['ai:project:read', 'ai:capability:read'])).toBe('/console/projects')
  })

  /** 后端为超级管理员返回 Sa-Token 全权限标识。 */
  it('识别星号全权限', () => {
    expect(hasPermissionCode(['*'], 'system:user:read')).toBe(true)
    expect(firstAccessiblePath(['*'])).toBe('/console/dashboard')
  })

  /** MCP Token 是所有完成改密用户都能进入的自助页面。 */
  it('无角色权限时最终进入 MCP Token 页面', () => {
    expect(firstAccessiblePath([])).toBe('/console/mcp-tokens')
  })

  /** 路由声明顺序与三级导航顺序一致，MCP Token 保持无额外权限。 */
  it('按运行、AI 配置和访问管理顺序声明所有路由', () => {
    expect(ACCESSIBLE_ROUTES).toEqual([
      { path: '/console/dashboard', permission: 'ai:dashboard:read' },
      { path: '/console/audit-logs', permission: 'ai:audit:read' },
      { path: '/console/system-audit', permission: 'system:audit:read' },
      { path: '/console/projects', permission: 'ai:project:read' },
      { path: '/console/scenarios', permission: 'ai:scenario:read' },
      { path: '/console/skills', permission: 'ai:skill:read' },
      { path: '/console/capabilities', permission: 'ai:capability:read' },
      { path: '/console/mcp-servers', permission: 'ai:mcp-server:read' },
      { path: '/console/prepare', permission: 'ai:context:prepare' },
      { path: '/console/users', permission: 'system:user:read' },
      { path: '/console/roles', permission: 'system:role:read' },
      { path: '/console/permissions', permission: 'system:permission:read' },
      { path: '/console/mcp-tokens', permission: null },
    ])
  })

  /** 页面路径、相对 segment 和权限必须由轻量共享描述符统一声明。 */
  it('公开控制台页面共享描述符', () => {
    const declarations = permissionDeclarations as typeof permissionDeclarations & {
      CONSOLE_PAGES?: Array<{ key: string; path: string; segment: string; permission: string | null }>
    }

    expect(declarations.CONSOLE_PAGES).toBeDefined()
    expect(declarations.CONSOLE_PAGES?.map(({ path, segment, permission }) => ({ path, segment, permission }))).toEqual(
      ACCESSIBLE_ROUTES.map(({ path, permission }) => ({ path, segment: path.replace('/console/', ''), permission })),
    )
  })
})
