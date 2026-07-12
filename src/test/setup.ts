/**
 * 前端测试环境入口。
 *
 * 集中注册 DOM 断言，保证页面测试使用用户可见行为而不是组件内部实现。
 */
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

/** 每个测试后清理 Portal 和路由树，避免抽屉内容泄漏到后续用例。 */
afterEach(() => cleanup())
