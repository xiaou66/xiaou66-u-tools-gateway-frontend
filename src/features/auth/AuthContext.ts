/**
 * 控制台认证 React 上下文。
 *
 * Context 与 Provider 组件分离，既保持 `useAuth` 的稳定依赖方向，也避免
 * Fast Refresh 因组件模块同时导出非组件值而失效。
 */
import { createContext } from 'react'
import type { AuthContextValue } from './types'

/** Provider 外部只能通过 `useAuth` 读取该上下文。 */
export const AuthContext = createContext<AuthContextValue | null>(null)
