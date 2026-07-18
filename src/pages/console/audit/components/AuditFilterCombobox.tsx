/**
 * Audit Log 远程筛选组合框。
 *
 * 该组件把远程候选加载、关键词防抖、分页和旧响应隔离在筛选控件内部，页面只
 * 保存已确认的完整候选项；因此候选接口失败不会被误当成自由文本提交。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDownIcon, RotateCcwIcon, XIcon } from 'lucide-react'
import { pageAuditFilterOptions } from '@/features/ai-config/api/auditLogs'
import type {
  AuditFilterField,
  AuditFilterOption,
  AuditFilterOptionsRequest,
} from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'
import { cn } from '@/shared/lib/utils'

/** 远程筛选候选固定分页大小。 */
const OPTION_PAGE_SIZE = 20
/** 搜索输入停止后的请求等待时间。 */
const SEARCH_DEBOUNCE_MS = 250
/** 距离列表底部多少像素时加载下一页。 */
const LOAD_MORE_THRESHOLD_PX = 24

/** 组合框可使用的联动字段，不包含当前 field。 */
export type AuditFilterDependencies = Pick<
  AuditFilterOptionsRequest,
  'projectKey' | 'scenarioKey' | 'toolSource' | 'serverKey'
>

/** Audit Log 远程筛选组合框属性。 */
export type AuditFilterComboboxProps = {
  /** 触发按钮稳定 ID。 */
  id?: string
  /** 候选字段。 */
  field: AuditFilterField
  /** 控件可访问名称。 */
  label: string
  /** 未选择时的显示文案。 */
  emptyLabel: string
  /** 当前完整候选项。 */
  value: AuditFilterOption | null
  /** 选择或清空候选。 */
  onValueChange: (value: AuditFilterOption | null) => void
  /** 可选联动条件。 */
  dependencies?: AuditFilterDependencies
  /** 父表单重置版本。 */
  resetVersion?: number
  /** API 契约异常交给页面边界。 */
  onContractError?: (error: TypeError) => void
}

/** 按候选值去重并保留最近一次返回的展示标签。 */
function mergeOptions(current: AuditFilterOption[], incoming: AuditFilterOption[]) {
  const merged = new Map(current.map((option) => [option.value, option]))
  incoming.forEach((option) => merged.set(option.value, option))
  return [...merged.values()]
}

/** 把联动条件编码为稳定依赖值，避免父组件每次渲染触发重载。 */
function dependencyKey(dependencies: AuditFilterDependencies | undefined): string {
  return [
    dependencies?.projectKey ?? '',
    dependencies?.scenarioKey ?? '',
    dependencies?.toolSource ?? '',
    dependencies?.serverKey ?? '',
  ].join('\u001f')
}

/** 远程候选状态机输入。 */
type AuditFilterOptionsInput = Pick<
  AuditFilterComboboxProps,
  'field' | 'dependencies' | 'resetVersion' | 'onContractError'
>

/** 远程候选状态机输出。 */
type AuditFilterOptionsState = {
  open: boolean
  setOpen: (open: boolean) => void
  keyword: string
  changeKeyword: (keyword: string) => void
  options: AuditFilterOption[]
  total: number
  loading: boolean
  error: string | null
  handleScroll: (event: React.UIEvent<HTMLDivElement>) => void
  retry: () => void
}

/** 管理候选加载、防抖、分页、重置和过期响应隔离。 */
function useAuditFilterOptions({
  field,
  dependencies,
  resetVersion = 0,
  onContractError,
}: AuditFilterOptionsInput): AuditFilterOptionsState {
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [options, setOptions] = useState<AuditFilterOption[]>([])
  const [total, setTotal] = useState(0)
  const [nextPage, setNextPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSequence = useRef(0)
  const previousResetVersion = useRef(resetVersion)
  const dependencySignature = dependencyKey(dependencies)

  /** 加载指定页并丢弃搜索期间已经过期的响应。 */
  const loadPage = useCallback(
    async (pageNo: number, query: string, replace: boolean) => {
      const sequence = ++requestSequence.current
      setLoading(true)
      setError(null)
      try {
        const page = await pageAuditFilterOptions({
          field,
          pageNo,
          pageSize: OPTION_PAGE_SIZE,
          ...(query ? { keyword: query } : {}),
          ...(dependencies?.projectKey ? { projectKey: dependencies.projectKey } : {}),
          ...(dependencies?.scenarioKey ? { scenarioKey: dependencies.scenarioKey } : {}),
          ...(dependencies?.toolSource ? { toolSource: dependencies.toolSource } : {}),
          ...(dependencies?.serverKey ? { serverKey: dependencies.serverKey } : {}),
        })
        if (sequence !== requestSequence.current) return
        setOptions((current) => mergeOptions(replace ? [] : current, page.list))
        setTotal(page.total)
        setNextPage(pageNo + 1)
      } catch (reason) {
        if (sequence !== requestSequence.current) return
        const message = reason instanceof Error ? reason.message : '候选加载失败'
        setError(message)
        if (!(reason instanceof Error)) {
          onContractError?.(new TypeError('审计筛选候选 API 边界收到非 Error 异常'))
        }
      } finally {
        if (sequence === requestSequence.current) setLoading(false)
      }
    },
    [dependencies?.projectKey, dependencies?.scenarioKey, dependencies?.serverKey, dependencies?.toolSource, field, onContractError],
  )

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedKeyword(keyword.trim()),
      SEARCH_DEBOUNCE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [keyword])

  useEffect(() => {
    if (!open) return
    setOptions([])
    setTotal(0)
    setNextPage(1)
    void loadPage(1, debouncedKeyword, true)
  }, [debouncedKeyword, dependencySignature, loadPage, open])

  useEffect(() => {
    if (previousResetVersion.current === resetVersion) return
    previousResetVersion.current = resetVersion
    requestSequence.current += 1
    setOpen(false)
    setKeyword('')
    setDebouncedKeyword('')
    setOptions([])
    setTotal(0)
    setNextPage(1)
    setLoading(false)
    setError(null)
  }, [resetVersion])

  /** 输入变化立即使旧请求失效，避免旧结果覆盖新关键词。 */
  const changeKeyword = (nextKeyword: string) => {
    requestSequence.current += 1
    setKeyword(nextKeyword)
  }

  /** 到达候选列表底部且仍有数据时加载下一页。 */
  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const element = event.currentTarget
    const reachesBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight <= LOAD_MORE_THRESHOLD_PX
    if (!reachesBottom || loading || options.length >= total || error) return
    void loadPage(nextPage, debouncedKeyword, false)
  }

  /** 失败页重试时保留当前关键词和联动条件。 */
  const retry = () => void loadPage(1, debouncedKeyword, true)

  return { open, setOpen, keyword, changeKeyword, options, total, loading, error, handleScroll, retry }
}

/** 渲染支持远程搜索和滚动分页的单选组合框。 */
export function AuditFilterCombobox({
  id,
  field,
  label,
  emptyLabel,
  value,
  onValueChange,
  dependencies,
  resetVersion = 0,
  onContractError,
}: AuditFilterComboboxProps) {
  const state = useAuditFilterOptions({ field, dependencies, resetVersion, onContractError })
  const { open, setOpen, keyword, changeKeyword, options, loading, error, handleScroll, retry } = state

  /** 选择候选后关闭弹层，父组件只接收真实候选。 */
  const selectOption = (option: AuditFilterOption) => {
    onValueChange(option)
    setOpen(false)
  }

  /** 清除当前候选并关闭弹层。 */
  const clearOption = () => {
    onValueChange(null)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative min-w-0 flex-1">
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            variant="outline"
            role="combobox"
            aria-label={label}
            aria-expanded={open}
            className={cn('w-full min-w-0 justify-between font-normal', value && 'pr-16')}
          >
            <span className="truncate">{value?.label ?? emptyLabel}</span>
            <ChevronDownIcon data-icon="inline-end" />
          </Button>
        </PopoverTrigger>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`清空${label}`}
            className="absolute top-1/2 right-7 -translate-y-1/2 text-muted-foreground"
            onClick={clearOption}
          >
            <XIcon data-icon="inline-start" />
          </Button>
        )}
      </div>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-72 p-1"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={keyword}
            placeholder={`搜索${label}`}
            aria-label={`搜索${label}`}
            onValueChange={changeKeyword}
          />
          <CommandList onScroll={handleScroll} aria-label={`${label}选项`}>
            <CommandEmpty>
              {loading ? '正在加载…' : error ? '候选加载失败' : '没有匹配项'}
            </CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={option.value}
                onSelect={() => selectOption(option)}
              >
                <span className="truncate">{option.label}</span>
                {option.deleted && <span className="text-xs text-muted-foreground">已删除</span>}
              </CommandItem>
            ))}
          </CommandList>
          {error && (
            <Button type="button" variant="ghost" size="sm" onClick={retry}>
              <RotateCcwIcon data-icon="inline-start" />
              重试
            </Button>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  )
}
