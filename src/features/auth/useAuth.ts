/**
 * 集中认证状态消费 Hook。
 *
 * 该文件为页面和路由提供稳定入口，并在遗漏根 Provider 时显式失败，避免
 * 静默退回匿名状态掩盖装配错误。
 */
import { useContext } from 'react'
import { AuthContext } from './AuthContext'
import type { AuthContextValue } from './types'

/** 读取根应用提供的认证状态与操作。 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内使用')
  }
  return context
}
