/**
 * 控制台上下文调试 API 契约测试。
 *
 * 页面必须通过受保护管理端点提交原始调试输入，不能绕过控制台 RBAC 边界
 * 调用运行态接口。
 */
import { describe, expect, it, vi } from 'vitest'
import { apiPost } from '@/shared/api/http'
import { prepareTaskContext } from './task'

vi.mock('@/shared/api/http', () => ({ apiPost: vi.fn() }))

describe('上下文调试 API', () => {
  /** 路径固定为管理端点，请求体字段不得被 API 层改写。 */
  it('调用受保护管理端点并透传请求体', async () => {
    const request = {
      projectKey: 'u-tools',
      task: '检查权限导航',
      clientType: 'codex',
      explicitScenarioKey: 'frontend',
    }
    vi.mocked(apiPost).mockResolvedValue({})

    await prepareTaskContext(request)

    expect(apiPost).toHaveBeenCalledWith('/admin/ai/context-debug/prepare', request)
  })
})
