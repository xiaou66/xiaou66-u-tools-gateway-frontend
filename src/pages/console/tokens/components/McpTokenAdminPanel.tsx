/**
 * 全局 MCP Token 管理面板。
 *
 * 该面板只由具备 `ai:mcp-token:manage-all` 的页面分支挂载，提供服务端分页、
 * 安全元数据筛选和二次确认禁用，不承载明文、创建、编辑或删除能力。
 */
import { useCallback, useEffect, useState } from 'react'
import { Ban, Search } from 'lucide-react'
import { disableAnyMcpToken, pageAllMcpTokens } from '@/features/ai-config/api/mcpTokens'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AdminMcpAccessToken, AdminMcpAccessTokenPageRequest } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import type { PageResult } from '@/shared/api/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/** 管理分页固定大小。 */
const PAGE_SIZE = 20
/** 未筛选状态的稳定表单值。 */
const ALL_STATUSES = 'all'

/** 管理筛选表单状态。 */
type AdminTokenFilters = {
  /** 用户 ID 输入文本，提交时转换为数字。 */
  userId: string
  /** 状态筛选表单值。 */
  status: string
}

/** 默认管理筛选。 */
const EMPTY_FILTERS: AdminTokenFilters = { userId: '', status: ALL_STATUSES }

/** 汇总全局 Token 分页与禁用状态。 */
function useMcpTokenAdminPanel() {
  const [pageNo, setPageNo] = useState(1)
  const [filters, setFilters] = useState<AdminTokenFilters>(EMPTY_FILTERS)
  const [query, setQuery] = useState<Pick<AdminMcpAccessTokenPageRequest, 'userId' | 'status'>>({})
  const [data, setData] = useState<PageResult<AdminMcpAccessToken>>({ list: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [disabling, setDisabling] = useState<AdminMcpAccessToken | null>(null)

  /** 读取当前管理分页，非 Error 拒绝会显式终止异步边界。 */
  const loadPage = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageAllMcpTokens({ pageNo, pageSize: PAGE_SIZE, ...query }))
    } catch (reason) {
      if (!(reason instanceof Error)) throw new TypeError('全局 MCP Token API 边界收到非 Error 异常')
      setError(reason.message)
    } finally {
      setLoading(false)
    }
  }, [pageNo, query])

  useEffect(() => { void loadPage() }, [loadPage])

  /** 提交筛选并回到第一页。 */
  const search = () => {
    setPageNo(1)
    setQuery({
      userId: filters.userId ? Number(filters.userId) : undefined,
      status: filters.status === ALL_STATUSES ? undefined : Number(filters.status) as AdminMcpAccessToken['status'],
    })
  }

  /** 二次确认后只禁用目标 Token，并刷新当前服务端分页。 */
  const confirmDisable = async () => {
    if (!disabling) return
    try {
      await disableAnyMcpToken(disabling.id)
      setDisabling(null)
      await loadPage()
    } catch (reason) {
      if (!(reason instanceof Error)) throw new TypeError('全局 MCP Token API 边界收到非 Error 异常')
      setError(reason.message)
    }
  }

  return { pageNo, setPageNo, filters, setFilters, query, data, loading, error, disabling, setDisabling, search, confirmDisable }
}

/** 渲染具备权限后才会挂载的全局 Token 管理面板。 */
export function McpTokenAdminPanel() {
  const state = useMcpTokenAdminPanel()
  const pageCount = Math.max(1, Math.ceil(state.data.total / PAGE_SIZE))
  return (
    <div className="flex flex-col gap-4 p-4">
      <FieldGroup className="rounded-lg border p-4 md:flex-row md:items-end">
        <Field><FieldLabel htmlFor="admin-token-user-id">用户 ID</FieldLabel><Input id="admin-token-user-id" inputMode="numeric" value={state.filters.userId} onChange={(event) => state.setFilters({ ...state.filters, userId: event.target.value })} /></Field>
        <Field><FieldLabel htmlFor="admin-token-status">Token 状态</FieldLabel><Select value={state.filters.status} onValueChange={(status) => state.setFilters({ ...state.filters, status })}><SelectTrigger id="admin-token-status" aria-label="Token 状态"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value={ALL_STATUSES}>全部状态</SelectItem><SelectItem value={String(STATUS_ENABLE)}>已启用</SelectItem><SelectItem value={String(STATUS_DISABLE)}>已禁用</SelectItem></SelectGroup></SelectContent></Select></Field>
        <Button variant="outline" onClick={state.search}><Search data-icon="inline-start" />查询全部 Token</Button>
      </FieldGroup>
      {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
      {state.loading ? <Skeleton className="h-80 rounded-lg" /> : <AdminTokenTable tokens={state.data.list} onDisable={state.setDisabling} />}
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><span>共 {state.data.total} 条，第 {state.pageNo} / {pageCount} 页</span><div className="flex gap-2"><Button variant="outline" disabled={state.pageNo <= 1 || state.loading} onClick={() => state.setPageNo((value) => value - 1)}>上一页</Button><Button variant="outline" disabled={state.pageNo >= pageCount || state.loading} onClick={() => state.setPageNo((value) => value + 1)}>下一页</Button></div></footer>
      <AdminTokenDisableDialog token={state.disabling} onClose={() => state.setDisabling(null)} onConfirm={state.confirmDisable} />
    </div>
  )
}

/** 全局 Token 表格属性。 */
type AdminTokenTableProps = {
  /** 当前页 Token 元数据。 */
  tokens: AdminMcpAccessToken[]
  /** 打开禁用确认。 */
  onDisable: (token: AdminMcpAccessToken) => void
}

/** 渲染不含敏感字段的全局 Token 元数据表。 */
function AdminTokenTable({ tokens, onDisable }: AdminTokenTableProps) {
  return (
    <Table><TableHeader><TableRow><TableHead>用户</TableHead><TableHead>名称</TableHead><TableHead>绑定范围</TableHead><TableHead>状态</TableHead><TableHead>过期时间</TableHead><TableHead>最近使用</TableHead><TableHead>创建时间</TableHead><TableHead className="text-right">操作</TableHead></TableRow></TableHeader><TableBody>
      {tokens.length === 0 ? <TableRow><TableCell colSpan={8} className="h-32 text-center text-sm text-muted-foreground">暂无符合条件的 Token。</TableCell></TableRow> : tokens.map((token) => <TableRow key={token.id}><TableCell>用户 #{token.userId}</TableCell><TableCell><div className="flex flex-col gap-1"><span className="font-medium">{token.name}</span><span className="text-xs text-muted-foreground">Token #{token.id}</span></div></TableCell><TableCell><div className="flex flex-col gap-1"><span>项目 #{token.projectId}</span><span className="text-xs text-muted-foreground">{token.scenarioId ? `场景 #${token.scenarioId}` : '默认场景'}</span></div></TableCell><TableCell><StatusBadge status={token.status} /></TableCell><TableCell>{token.expiresAt || '永不过期'}</TableCell><TableCell><div className="flex flex-col gap-1"><span>{token.lastUsedTime || '-'}</span><span className="text-xs text-muted-foreground">{token.lastUsedIp || '-'}</span></div></TableCell><TableCell>{token.createTime}</TableCell><TableCell className="text-right"><Button variant="outline" size="sm" disabled={token.status !== STATUS_ENABLE} aria-label={`禁用${token.name}`} onClick={() => onDisable(token)}><Ban data-icon="inline-start" />禁用</Button></TableCell></TableRow>)}
    </TableBody></Table>
  )
}

/** 全局 Token 禁用确认属性。 */
type AdminTokenDisableDialogProps = {
  /** 待禁用 Token。 */
  token: AdminMcpAccessToken | null
  /** 关闭确认。 */
  onClose: () => void
  /** 执行禁用。 */
  onConfirm: () => Promise<void>
}

/** 对跨用户 Token 禁用提供不可跳过的二次确认。 */
function AdminTokenDisableDialog({ token, onClose, onConfirm }: AdminTokenDisableDialogProps) {
  return (
    <AlertDialog open={Boolean(token)} onOpenChange={(open) => { if (!open) onClose() }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>确认禁用全局 Token？</AlertDialogTitle><AlertDialogDescription>禁用后该 Token 将无法继续访问 MCP Gateway，且不能在此恢复。</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>取消</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={(event) => { event.preventDefault(); void onConfirm() }}>确认禁用</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  )
}
