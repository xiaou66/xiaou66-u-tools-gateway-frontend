/**
 * 通用加载态 Hook。
 *
 * 该文件用于把异步动作与加载状态绑定，避免页面反复手写 setLoading 和
 * try/finally。它不理解任何业务 API，因此适合表单提交、列表行操作等跨页面场景。
 */
import { useCallback, useMemo, useState } from 'react'

/**
 * 可被加载态包装的同步或异步函数。
 */
type LoadableFunction<TArgs extends unknown[], TResult> = (...args: TArgs) => TResult | Promise<TResult>

/**
 * 单步加载态返回值。
 */
export type SingleLoadingResult<TArgs extends unknown[], TResult> = [(...args: TArgs) => Promise<TResult | undefined>, boolean]

/**
 * 多实例加载态返回值。
 */
export type MultiLoadingResult<TKey, TArgs extends unknown[], TResult> = [
  (...args: TArgs) => Promise<TResult>,
  (uniqueKey: TKey) => boolean,
  TKey[],
]

/**
 * 为单个异步动作提供加载态。
 *
 * 适用于表单提交、确认操作等同一时间只允许执行一次的动作。重复触发时直接返回
 * `undefined`，避免双提交；业务错误继续抛给调用方处理。
 */
export function useSingleLoading<TArgs extends unknown[], TResult>(
  func: LoadableFunction<TArgs, TResult>,
): SingleLoadingResult<TArgs, TResult> {
  const [loading, setLoading] = useState(false)

  const proxyFunc = useCallback(
    async (...args: TArgs) => {
      if (loading) {
        return undefined
      }
      setLoading(true)
      try {
        return await Promise.resolve(func(...args))
      } finally {
        setLoading(false)
      }
    },
    [func, loading],
  )

  return [proxyFunc, loading]
}

/**
 * 为多个独立对象提供加载态。
 *
 * 适用于列表行级操作，例如按资源 ID 判断某一行是否正在保存。相同 key 的操作会
 * 独立进入和退出队列；调用方可用 `isLoading(key)` 渲染局部加载反馈。
 */
export function useMultiLoading<TKey, TArgs extends unknown[], TResult>(
  func: LoadableFunction<TArgs, TResult>,
  getLoadUniqueKey: (...args: TArgs) => TKey,
): MultiLoadingResult<TKey, TArgs, TResult> {
  const [loadingKeys, setLoadingKeys] = useState<TKey[]>([])

  const proxyFunc = useCallback(
    async (...args: TArgs) => {
      const loadUniqueKey = getLoadUniqueKey(...args)
      setLoadingKeys((current) => [...current, loadUniqueKey])
      try {
        return await Promise.resolve(func(...args))
      } finally {
        setLoadingKeys((current) => current.filter((item) => item !== loadUniqueKey))
      }
    },
    [func, getLoadUniqueKey],
  )

  const isLoading = useMemo(() => {
    return (uniqueKey: TKey) => loadingKeys.includes(uniqueKey)
  }, [loadingKeys])

  return [proxyFunc, isLoading, loadingKeys]
}
