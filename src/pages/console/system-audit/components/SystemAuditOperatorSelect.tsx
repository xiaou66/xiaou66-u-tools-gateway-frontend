/**
 * 系统审计操作者远程选择器。
 *
 * 该组件按需分页读取最小用户选项，并隔离快速搜索产生的过期响应；页面只接收
 * 完整用户选项，提交时再转换为用户 ID，避免显示文本与稳定标识失配。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { pageUserOptions } from '@/features/system-access/api/users'
import type { SystemUserOption } from '@/features/system-access/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'

/** 用户选项接口固定分页大小。 */
const OPTION_PAGE_SIZE = 20
/** 搜索输入停止后的请求等待时间。 */
const SEARCH_DEBOUNCE_MS = 300
/** 距离列表底部多少像素时加载下一页。 */
const LOAD_MORE_THRESHOLD_PX = 24

/** 系统审计操作者选择器属性。 */
export type SystemAuditOperatorSelectProps = {
  /** 当前选中的完整用户选项。 */
  value: SystemUserOption | null
  /** 父筛选器重置版本，每次递增都清空当前搜索状态。 */
  resetVersion: number
  /** 选择全部或具体用户。 */
  onValueChange: (value: SystemUserOption | null) => void
  /** API 违反 Error 契约时交给页面错误边界。 */
  onContractError: (error: TypeError) => void
}

/** 无关键词列表缓存，重置搜索时避免重复请求第一页。 */
type DefaultCache = {
  /** 已加载的默认选项。 */
  options: SystemUserOption[]
  /** 服务端总数。 */
  total: number
  /** 下一页页码。 */
  nextPage: number
}

/** 远程用户选项状态机输入。 */
type OperatorOptionsInput = Pick<SystemAuditOperatorSelectProps, 'resetVersion' | 'onContractError'>

/** 按首次出现顺序合并用户选项，服务端重复 ID 不产生重复行。 */
function mergeUserOptions(current: SystemUserOption[], incoming: SystemUserOption[]): SystemUserOption[] {
  const merged = new Map(current.map((item) => [item.id, item]))
  incoming.forEach((item) => {
    if (!merged.has(item.id)) merged.set(item.id, item)
  })
  return [...merged.values()]
}

/** 管理按需加载、搜索、防旧响应覆盖和失败页重试。 */
function useOperatorOptions({ resetVersion, onContractError }: OperatorOptionsInput) {
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [options, setOptions] = useState<SystemUserOption[]>([])
  const [total, setTotal] = useState(0)
  const [nextPage, setNextPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [failedPage, setFailedPage] = useState<number | null>(null)
  const requestSequence = useRef(0)
  const optionsRef = useRef<SystemUserOption[]>([])
  const defaultCacheRef = useRef<DefaultCache | null>(null)
  const failedPageRef = useRef<number | null>(null)
  const lastResetVersion = useRef(resetVersion)
  const wasOpenRef = useRef(false)

  /** 将新选项同时写入状态和同步引用，供连续分页安全合并。 */
  const replaceOptions = useCallback((next: SystemUserOption[]) => {
    optionsRef.current = next
    setOptions(next)
  }, [])

  /** 请求指定页，并丢弃搜索期间已经失效的异步响应。 */
  const loadPage = useCallback(async (pageNo: number, query: string, replace: boolean) => {
    const sequence = ++requestSequence.current
    setLoading(true)
    try {
      const page = await pageUserOptions({
        pageNo,
        pageSize: OPTION_PAGE_SIZE,
        ...(query ? { keyword: query } : {}),
      })
      if (sequence !== requestSequence.current) return
      const existingCount = replace ? 0 : optionsRef.current.length
      if (page.list.length === 0 && existingCount < page.total) {
        throw new Error('用户选项分页总数与列表数据不一致')
      }
      const merged = mergeUserOptions(replace ? [] : optionsRef.current, page.list)
      replaceOptions(merged)
      setTotal(page.total)
      setNextPage(pageNo + 1)
      failedPageRef.current = null
      setFailedPage(null)
      if (!query) {
        defaultCacheRef.current = { options: merged, total: page.total, nextPage: pageNo + 1 }
      }
    } catch (reason) {
      if (sequence !== requestSequence.current) return
      failedPageRef.current = pageNo
      setFailedPage(pageNo)
      if (reason instanceof Error) toast.error(reason.message)
      else onContractError(new TypeError('用户选项 API 边界收到非 Error 异常'))
    } finally {
      if (sequence === requestSequence.current) setLoading(false)
    }
  }, [onContractError, replaceOptions])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [keyword])

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false
      return
    }
    const openedNow = !wasOpenRef.current
    wasOpenRef.current = true
    if (openedNow && failedPageRef.current !== null) {
      void loadPage(failedPageRef.current, debouncedKeyword, false)
      return
    }
    if (openedNow && !debouncedKeyword && defaultCacheRef.current) {
      const cached = defaultCacheRef.current
      replaceOptions(cached.options)
      setTotal(cached.total)
      setNextPage(cached.nextPage)
      return
    }
    replaceOptions([])
    setTotal(0)
    setNextPage(1)
    failedPageRef.current = null
    setFailedPage(null)
    void loadPage(1, debouncedKeyword, true)
  }, [debouncedKeyword, loadPage, open, replaceOptions])

  useEffect(() => {
    if (lastResetVersion.current === resetVersion) return
    lastResetVersion.current = resetVersion
    requestSequence.current += 1
    setOpen(false)
    setKeyword('')
    setDebouncedKeyword('')
    const cached = defaultCacheRef.current
    replaceOptions(cached?.options ?? [])
    setTotal(cached?.total ?? 0)
    setNextPage(cached?.nextPage ?? 1)
    failedPageRef.current = null
    setFailedPage(null)
    setLoading(false)
  }, [replaceOptions, resetVersion])

  /** 输入变化立即使旧请求失效，不等待防抖计时结束。 */
  const changeKeyword = (value: string) => {
    requestSequence.current += 1
    setKeyword(value)
  }

  /** 到达列表底部且仍有数据时读取下一页。 */
  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const element = event.currentTarget
    const reachesBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= LOAD_MORE_THRESHOLD_PX
    if (!reachesBottom || loading || options.length >= total || failedPage !== null) return
    void loadPage(nextPage, debouncedKeyword, false)
  }

  return { open, setOpen, keyword, changeKeyword, options, total, loading, handleScroll }
}

/** 把用户选项渲染为固定用户名和显示名称组合。 */
function optionLabel(option: SystemUserOption): string {
  return `${option.username}（${option.displayName}）`
}

/** 渲染支持搜索与滚动分页的操作者下拉。 */
export function SystemAuditOperatorSelect(props: SystemAuditOperatorSelectProps) {
  const { value, onValueChange } = props
  const state = useOperatorOptions(props)

  /** 选择后关闭弹层，完整选项交给父筛选器保存。 */
  const select = (option: SystemUserOption | null) => {
    onValueChange(option)
    state.setOpen(false)
  }

  return (
    <Popover open={state.open} onOpenChange={state.setOpen}>
      <PopoverTrigger asChild>
        <Button
          id="audit-operator"
          variant="outline"
          role="combobox"
          aria-label="操作者"
          aria-expanded={state.open}
          className="w-full justify-between font-normal"
        >
          <span className="truncate">{value ? optionLabel(value) : '全部操作者'}</span>
          <ChevronDown data-icon="inline-end" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-72">
        <Input
          value={state.keyword}
          placeholder="搜索用户名或显示名称"
          aria-label="搜索操作者"
          onChange={(event) => state.changeKeyword(event.target.value)}
        />
        <div
          role="listbox"
          aria-label="操作者选项"
          className="flex max-h-64 flex-col gap-1 overflow-y-auto"
          onScroll={state.handleScroll}
        >
          <Button variant="ghost" size="sm" role="option" aria-selected={value === null} className="justify-start" onClick={() => select(null)}>
            全部操作者
          </Button>
          {state.options.map((option) => (
            <Button
              key={option.id}
              variant="ghost"
              size="sm"
              role="option"
              aria-selected={value?.id === option.id}
              className="justify-start"
              onClick={() => select(option)}
            >
              {optionLabel(option)}
            </Button>
          ))}
          {state.loading && <p className="px-2 py-1 text-sm text-muted-foreground">正在加载用户选项…</p>}
          {!state.loading && state.options.length === 0 && state.total === 0 && (
            <p className="px-2 py-1 text-sm text-muted-foreground">没有匹配用户</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
