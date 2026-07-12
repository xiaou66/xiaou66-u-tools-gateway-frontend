/**
 * Audit Log 管理页面。
 *
 * 页面以服务端分页和组合筛选为边界，提供只读列表与详情抽屉，服务内部排障而
 * 不扩展为审计数据编辑、删除或导出工具。
 */
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getAuditLog, pageAuditLogs } from '@/features/ai-config/api/auditLogs'
import type { AuditLog } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { AuditLogDetailDrawer } from './components/AuditLogDetailDrawer'
import { AuditLogFilters, type AuditLogFiltersValue } from './components/AuditLogFilters'
import { AuditLogTable } from './components/AuditLogTable'

const PAGE_SIZE = 20

/** 渲染审计日志管理页。 */
export function AuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [pageNo, setPageNo] = useState(1)
  const [filters, setFilters] = useState<AuditLogFiltersValue>({})
  const [data, setData] = useState<PageResult<AuditLog>>({ list: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<AuditLog | null>(null)
  const [detailError, setDetailError] = useState('')
  const auditId = parseAuditId(searchParams.get('auditId'))

  /** 读取当前服务端分页。 */
  const loadPage = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageAuditLogs({ pageNo, pageSize: PAGE_SIZE, ...filters }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '加载审计日志失败')
    } finally {
      setLoading(false)
    }
  }, [filters, pageNo])

  useEffect(() => { void loadPage() }, [loadPage])

  useEffect(() => {
    if (!auditId) {
      setDetail(null)
      setDetailError('')
      return
    }
    setDetail(null)
    setDetailError('')
    void getAuditLog(auditId)
      .then(setDetail)
      .catch((reason: unknown) => setDetailError(reason instanceof Error ? reason.message : '加载审计详情失败'))
  }, [auditId])

  /** 应用筛选并从第一页重新查询。 */
  const applyFilters = (next: AuditLogFiltersValue) => {
    setPageNo(1)
    setFilters(next)
  }

  /** 通过 URL 保存详情深链。 */
  const openDetail = (id: number) => setSearchParams({ auditId: id.toString() })

  /** 关闭详情并移除深链参数。 */
  const closeDetail = (open: boolean) => {
    if (!open) setSearchParams({})
  }

  const pageCount = Math.max(1, Math.ceil(data.total / PAGE_SIZE))

  return (
    <section className="flex min-h-svh flex-col gap-5 p-6">
      <header><h1 className="text-2xl font-semibold tracking-normal">Audit Log</h1><p className="mt-1 text-sm text-muted-foreground">Gateway 调用审计与只读排障摘要</p></header>
      <AuditLogFilters value={filters} onSubmit={applyFilters} />
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {loading ? <Skeleton className="h-80 rounded-lg" /> : <AuditLogTable items={data.list} onView={openDetail} />}
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>共 {data.total} 条，第 {pageNo} / {pageCount} 页</span>
        <div className="flex gap-2">
          <Button variant="outline" disabled={pageNo <= 1 || loading} onClick={() => setPageNo((current) => current - 1)}>上一页</Button>
          <Button variant="outline" disabled={pageNo >= pageCount || loading} onClick={() => setPageNo((current) => current + 1)}>下一页</Button>
        </div>
      </footer>
      <AuditLogDetailDrawer open={Boolean(auditId)} item={detail} error={detailError} onOpenChange={closeDetail} />
    </section>
  )
}

/** 将 URL 参数转换为有效正整数审计 ID。 */
function parseAuditId(value: string | null) {
  if (!value) return null
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}
