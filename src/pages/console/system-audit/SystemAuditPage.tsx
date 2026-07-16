/**
 * 系统操作审计页面。
 *
 * 页面提供身份与授权事件的服务端分页调查入口；清空操作仅对同时具备权限码
 * 与 `super_admin` 角色的身份展示，并在成功后重新读取当前分页。
 */
import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/useAuth'
import { PERMISSIONS } from '@/features/auth/permissions'
import {
  clearSystemAuditLogs,
  getSystemAuditLog,
  listSystemAuditEventOptions,
  pageSystemAuditLogs,
} from '@/features/system-access/api/systemAudit'
import type { SystemAuditEventOption, SystemAuditLog, SystemAuditPageRequest } from '@/features/system-access/types'
import type { PageResult } from '@/shared/api/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { SystemAuditClearDialog } from './components/SystemAuditClearDialog'
import { SystemAuditDetailDrawer } from './components/SystemAuditDetailDrawer'
import { SystemAuditFilters, type SystemAuditFiltersValue } from './components/SystemAuditFilters'
import { SystemAuditTable } from './components/SystemAuditTable'

/** 系统审计固定服务端分页大小。 */
const PAGE_SIZE = 20
/** 清空审计要求的稳定角色编码。 */
const SUPER_ADMIN_ROLE = 'super_admin'

/** 汇总系统审计分页、详情与清空状态。 */
function useSystemAuditPage() {
  const auth = useAuth()
  const [pageNo, setPageNo] = useState(1)
  const [filters, setFilters] = useState<SystemAuditFiltersValue>({})
  const [eventOptions, setEventOptions] = useState<SystemAuditEventOption[]>([])
  const [data, setData] = useState<PageResult<SystemAuditLog>>({ list: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [boundaryError, setBoundaryError] = useState<TypeError | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [detail, setDetail] = useState<SystemAuditLog | null>(null)
  const [detailError, setDetailError] = useState('')
  const [clearOpen, setClearOpen] = useState(false)
  const [clearError, setClearError] = useState('')

  /** 将违反 API Error 契约的拒绝转交 React 错误边界。 */
  const apiErrorMessage = useCallback((reason: unknown): string | null => {
    if (reason instanceof Error) return reason.message
    setBoundaryError(new TypeError('系统审计 API 边界收到非 Error 异常'))
    return null
  }, [])

  /** 接收子组件已经规范化的 API 契约错误。 */
  const reportContractError = useCallback((contractError: TypeError) => {
    setBoundaryError(contractError)
  }, [])

  /** 读取当前服务端分页。 */
  const loadPage = useCallback(async () => {
    setLoading(true)
    setError('')
    const request: SystemAuditPageRequest = { pageNo, pageSize: PAGE_SIZE, ...filters }
    try { setData(await pageSystemAuditLogs(request)) }
    catch (reason) {
      const message = apiErrorMessage(reason)
      if (message !== null) setError(message)
    }
    finally { setLoading(false) }
  }, [apiErrorMessage, filters, pageNo])

  useEffect(() => { void loadPage() }, [loadPage])
  useEffect(() => {
    void listSystemAuditEventOptions()
      .then(setEventOptions)
      .catch((reason: unknown) => {
        const message = apiErrorMessage(reason)
        if (message !== null) toast.error(message)
      })
  }, [apiErrorMessage])
  useEffect(() => {
    if (!detailId) { setDetail(null); setDetailError(''); return }
    setDetail(null)
    setDetailError('')
    void getSystemAuditLog(detailId).then(setDetail).catch((reason: unknown) => {
      const message = apiErrorMessage(reason)
      if (message !== null) setDetailError(message)
    })
  }, [apiErrorMessage, detailId])

  /** 应用筛选后返回第一页。 */
  const applyFilters = (next: SystemAuditFiltersValue) => { setPageNo(1); setFilters(next) }

  /** 清空组合条件后立即回到第一页重新查询。 */
  const resetFilters = () => { setPageNo(1); setFilters({}) }

  /** 二次认证清空后关闭确认，并确保从有效分页读取新的清空事件。 */
  const clearLogs = async (currentPassword: string) => {
    setClearError('')
    try {
      await clearSystemAuditLogs({ currentPassword })
      setClearOpen(false)
      if (pageNo === 1) await loadPage()
      else setPageNo(1)
      toast.success('系统审计已清空')
    } catch (reason) {
      const message = apiErrorMessage(reason)
      if (message !== null) setClearError(message)
    }
  }

  /** 打开或关闭清空确认时移除上一次提交错误。 */
  const changeClearOpen = (open: boolean) => { setClearError(''); setClearOpen(open) }

  /** 超级管理员角色和清空权限必须同时满足。 */
  const canClear = Boolean(auth.identity?.roles.includes(SUPER_ADMIN_ROLE) && auth.hasPermission(PERMISSIONS.SYSTEM_AUDIT_CLEAR))
  /** 操作者筛选只对拥有最小用户选项权限的身份开放。 */
  const canReadUserOptions = auth.hasPermission(PERMISSIONS.SYSTEM_USER_READ_OPTIONS)
  return {
    pageNo, setPageNo, data, loading, error, boundaryError, eventOptions,
    detailId, setDetailId, detail, detailError, clearOpen, clearError,
    changeClearOpen, applyFilters, resetFilters, clearLogs, reportContractError,
    canClear, canReadUserOptions,
  }
}

/** 渲染系统操作审计管理页。 */
export function SystemAuditPage() {
  const state = useSystemAuditPage()
  if (state.boundaryError) throw state.boundaryError
  const pageCount = Math.max(1, Math.ceil(state.data.total / PAGE_SIZE))
  return (
    <section className="flex min-h-svh flex-col gap-5 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-normal">系统审计</h1><p className="mt-1 text-sm text-muted-foreground">调查身份认证、用户与角色授权变化。</p></div>{state.canClear && <Button variant="destructive" aria-label="清空系统审计" onClick={() => state.changeClearOpen(true)}><Trash2 data-icon="inline-start" />清空审计</Button>}</header>
      <SystemAuditFilters
        eventOptions={state.eventOptions}
        showOperator={state.canReadUserOptions}
        onSubmit={state.applyFilters}
        onReset={state.resetFilters}
        onContractError={state.reportContractError}
      />
      {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
      {state.loading ? <Skeleton className="h-80 rounded-lg" /> : <SystemAuditTable logs={state.data.list} onView={state.setDetailId} />}
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><span>共 {state.data.total} 条，第 {state.pageNo} / {pageCount} 页</span><div className="flex gap-2"><Button variant="outline" disabled={state.pageNo <= 1 || state.loading} onClick={() => state.setPageNo((value) => value - 1)}>上一页</Button><Button variant="outline" disabled={state.pageNo >= pageCount || state.loading} onClick={() => state.setPageNo((value) => value + 1)}>下一页</Button></div></footer>
      <SystemAuditDetailDrawer open={Boolean(state.detailId)} log={state.detail} error={state.detailError} onOpenChange={(open) => { if (!open) state.setDetailId(null) }} />
      <SystemAuditClearDialog open={state.clearOpen} error={state.clearError} onOpenChange={state.changeClearOpen} onConfirm={state.clearLogs} />
    </section>
  )
}
