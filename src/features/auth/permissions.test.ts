/**
 * 前端权限声明测试。
 *
 * 该文件固定现有业务页面的导航优先级和所有用户可访问的最终落点，避免
 * 登录默认页与路由守卫采用不同规则。
 */
import { describe, expect, it } from 'vitest'
import { firstAccessiblePath, hasPermissionCode } from './permissions'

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
})
