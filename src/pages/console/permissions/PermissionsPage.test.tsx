/**
 * 权限目录页面测试。
 *
 * 页面必须使用中文名称作为主信息、稳定权限码作为辅助信息，并保持目录完全
 * 只读，防止前端出现在线创建权限的错误入口。
 */
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listPermissions } from '@/features/system-access/api/permissions'
import { PermissionsPage } from './PermissionsPage'

vi.mock('@/features/system-access/api/permissions', () => ({ listPermissions: vi.fn() }))

describe('PermissionsPage', () => {
  beforeEach(() => {
    vi.mocked(listPermissions).mockResolvedValue([
      { id: 1, code: 'system:user:read', name: '查看用户', description: '查看用户列表与详情', domain: 'system', resource: 'user', action: 'read', displayOrder: 1 },
      { id: 2, code: 'ai:project:create', name: '创建项目', description: '创建项目配置', domain: 'ai', resource: 'project', action: 'create', displayOrder: 2 },
    ])
  })

  /** 目录按中文领域与资源分组，且不存在写入口。 */
  it('只读展示中文分组与稳定权限码', async () => {
    render(<PermissionsPage />)
    expect(await screen.findByText('系统管理')).toBeInTheDocument()
    expect(screen.getByText('用户管理')).toBeInTheDocument()
    expect(screen.getByText('AI 配置')).toBeInTheDocument()
    expect(screen.getByText('项目管理')).toBeInTheDocument()
    expect(screen.getByText('查看用户')).toBeInTheDocument()
    expect(screen.getByText('system:user:read')).toBeInTheDocument()
    expect(screen.getByText('查看')).toBeInTheDocument()
    expect(screen.getByText('read')).toBeInTheDocument()
    expect(screen.getByText('创建')).toBeInTheDocument()
    expect(screen.getByText('create')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /创建|编辑|删除/ })).not.toBeInTheDocument()
  })
})
