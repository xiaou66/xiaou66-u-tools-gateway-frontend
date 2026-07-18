/**
 * 前端测试环境入口。
 *
 * 集中注册 DOM 断言和浏览器能力基线，保证页面测试使用用户可见行为，并
 * 允许响应式公共组件在 jsdom 中按真实媒体查询接口运行。
 */
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

/** jsdom 不实现 matchMedia，此基线固定为窄屏，单组件测试可按用例覆盖。 */
window.matchMedia = vi.fn().mockImplementation((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  dispatchEvent: vi.fn(),
}))

/** 每个测试后清理 Portal 和路由树，避免抽屉内容泄漏到后续用例。 */
afterEach(() => cleanup())
