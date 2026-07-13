/**
 * 控制台权限导航测试。
 *
 * 该文件锁定导航分组、权限过滤和当前路由展开规则，避免前端入口展示与
 * 路由权限边界脱节。
 */
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/features/auth/useAuth'
import { ConsoleLayout } from './ConsoleLayout'

vi.mock('@/features/auth/useAuth', () => ({ useAuth: vi.fn() }))

const mockedUseAuth = vi.mocked(useAuth)
let permissions: string[]

/** 使用指定权限和地址渲染控制台布局。 */
function renderLayout(path: string) {
  mockedUseAuth.mockReturnValue({
    hasPermission: (code: string) => permissions.includes('*') || permissions.includes(code),
    logout: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>)
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/console" element={<ConsoleLayout />}>
          <Route path="*" element={<p>页面正文</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('ConsoleLayout 权限导航', () => {
  beforeEach(() => {
    permissions = []
  })

  /** 空分组不占据导航空间，无角色用户仍能管理自己的 MCP Token。 */
  it('过滤无权菜单并隐藏空分组', () => {
    renderLayout('/console/mcp-tokens')

    expect(screen.queryByRole('button', { name: '运行' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'AI 配置' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '访问管理' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'MCP Token' })).toHaveAttribute('href', '/console/mcp-tokens')
    expect(screen.queryByRole('link', { name: '用户' })).not.toBeInTheDocument()
  })

  /** 当前页面所在分组必须展开，不能让高亮页面藏在关闭分组中。 */
  it('默认展开当前路由所在分组', () => {
    permissions = ['ai:project:read']
    renderLayout('/console/projects')

    expect(screen.getByRole('button', { name: 'AI 配置' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: '项目' })).toHaveAttribute('aria-current', 'page')
  })

  /** 分组按钮为 shadcn 图标声明位置，并提供展开旋转所需的 group 宿主。 */
  it('声明分组图标位置和展开旋转宿主', () => {
    permissions = ['ai:project:read']
    renderLayout('/console/projects')

    const trigger = screen.getByRole('button', { name: 'AI 配置' })
    const icons = trigger.querySelectorAll('[data-icon]')
    expect(trigger).toHaveClass('group')
    expect(icons).toHaveLength(2)
    expect(icons[0]).toHaveAttribute('data-icon', 'inline-start')
    expect(icons[1]).toHaveAttribute('data-icon', 'inline-end')
    expect(icons[1]).toHaveClass('group-aria-expanded:rotate-180')
  })

  /** 全权限身份看到的菜单必须与登录默认落点采用同一固定业务顺序。 */
  it('按运行、AI 配置和访问管理顺序展示完整菜单', () => {
    permissions = ['*']
    renderLayout('/console/dashboard')

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual([
      '运行概览',
      'MCP 审计',
      '系统审计',
      '项目',
      '场景',
      '技能',
      '能力',
      'MCP Server',
      '上下文调试',
      '用户',
      '角色',
      '权限目录',
      'MCP Token',
    ])
  })
})
