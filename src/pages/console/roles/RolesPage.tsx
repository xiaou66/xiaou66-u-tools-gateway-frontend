/**
 * 角色管理页面。
 *
 * 页面负责角色分页、生命周期和权限整体替换；内置角色不渲染写入口，删除
 * 条件在表格可见，授权冲突会刷新最新服务端版本后保留错误提示。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/useAuth'
import { PERMISSIONS } from '@/features/auth/permissions'
import { listPermissions } from '@/features/system-access/api/permissions'
import { createRole, deleteRole, pageRoles, syncRolePermissions, updateRole, updateRoleStatus } from '@/features/system-access/api/roles'
import type { SystemPermission, SystemRole, SystemRoleCreateRequest, SystemRolePermissionsRequest } from '@/features/system-access/types'
import { ApiError, type PageResult } from '@/shared/api/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { RoleDangerDialog, RoleFormDialog, RolePermissionsDrawer } from './components/RoleDialogs'
import { RoleTable, type RoleRowActions } from './components/RoleTable'

/** 角色列表固定分页大小。 */
const PAGE_SIZE = 20

/** 角色筛选条件。 */
type RoleFilters = {
  /** 角色编码或名称关键字。 */
  keyword?: string
  /** 启用状态；未设置时查询全部状态。 */
  enabled?: boolean
}
/** 角色危险操作状态。 */
type DangerState = {
  /** 当前操作角色。 */
  role: SystemRole
  /** 需要二次确认的操作类型。 */
  action: 'status' | 'delete'
} | null

/** 汇总角色页面状态和写操作。 */
function useRolesPage() {
  const auth = useAuth()
  const [pageNo, setPageNo] = useState(1)
  const [filters, setFilters] = useState<RoleFilters>({})
  const [data, setData] = useState<PageResult<SystemRole>>({ list: [], total: 0 })
  const [permissions, setPermissions] = useState<SystemPermission[]>([])
  const [permissionsReady, setPermissionsReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [boundaryError, setBoundaryError] = useState<TypeError | null>(null)
  const [modalError, setModalError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SystemRole | null>(null)
  const [permissionRole, setPermissionRole] = useState<SystemRole | null>(null)
  const [danger, setDanger] = useState<DangerState>(null)
  const canReadPermissions = auth.hasPermission(PERMISSIONS.SYSTEM_PERMISSION_READ)
  const canAssignPermissions = auth.hasPermission(PERMISSIONS.SYSTEM_ROLE_ASSIGN_PERMISSION)
  const needsPermissionDirectory = canReadPermissions && canAssignPermissions

  /** 将违反 API Error 契约的拒绝转交 React 错误边界。 */
  const apiErrorMessage = useCallback((reason: unknown): string | null => {
    if (reason instanceof Error) return reason.message
    setBoundaryError(new TypeError('角色管理 API 边界收到非 Error 异常'))
    return null
  }, [])

  /** 读取当前角色分页。 */
  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setData(await pageRoles({ pageNo, pageSize: PAGE_SIZE, ...filters })) }
    catch (reason) {
      const message = apiErrorMessage(reason)
      if (message !== null) setError(message)
    }
    finally { setLoading(false) }
  }, [apiErrorMessage, filters, pageNo])

  useEffect(() => { void loadRoles() }, [loadRoles])
  useEffect(() => {
    if (!needsPermissionDirectory) return
    void listPermissions()
      .then((nextPermissions) => { setPermissions(nextPermissions); setPermissionsReady(true) })
      .catch((reason: unknown) => {
        const message = apiErrorMessage(reason)
        if (message !== null) setError(message)
      })
  }, [apiErrorMessage, needsPermissionDirectory])

  /** 执行角色写操作并按需处理授权冲突。 */
  const mutate = async (operation: () => Promise<unknown>, close: () => void) => {
    setError('')
    setModalError('')
    try { await operation(); close(); await loadRoles(); toast.success('角色信息已更新') }
    catch (reason) {
      const message = apiErrorMessage(reason)
      if (message === null) return
      if (reason instanceof ApiError && reason.code === 409) {
        close()
        await loadRoles()
        setError(message)
        return
      }
      setModalError(message)
    }
  }

  /** 保存创建或编辑表单。 */
  const submitForm = async (form: SystemRoleCreateRequest) => {
    if (editing) {
      await mutate(() => updateRole({ id: editing.id, name: form.name, description: form.description }), () => { setEditing(null); setFormOpen(false) })
      return
    }
    await mutate(() => createRole(form), () => setFormOpen(false))
  }

  /** 执行已确认的状态或删除操作。 */
  const confirmDanger = async () => {
    if (!danger) return
    const operation = danger.action === 'delete' ? () => deleteRole(danger.role.id) : () => updateRoleStatus({ id: danger.role.id, enabled: !danger.role.enabled })
    await mutate(operation, () => setDanger(null))
  }

  /** 目录只包含当前操作者实时拥有的可授予权限。 */
  const grantablePermissions = useMemo(() => canReadPermissions ? permissions.filter((permission) => auth.hasPermission(permission.code)) : [], [auth, canReadPermissions, permissions])
  const grantablePermissionIds = useMemo(() => new Set(grantablePermissions.map((permission) => permission.id)), [grantablePermissions])

  /** 内置角色不允许写，越界角色不允许进入权限整体替换。 */
  const actionsFor = (role: SystemRole): RoleRowActions => ({
    edit: !role.builtIn && auth.hasPermission(PERMISSIONS.SYSTEM_ROLE_UPDATE),
    status: !role.builtIn && auth.hasPermission(PERMISSIONS.SYSTEM_ROLE_UPDATE_STATUS),
    delete: !role.builtIn && auth.hasPermission(PERMISSIONS.SYSTEM_ROLE_DELETE),
    permissions: permissionsReady && needsPermissionDirectory && !role.builtIn,
    permissionsBlocked: role.permissionIds.some((id) => !grantablePermissionIds.has(id)),
  })

  return { auth, pageNo, setPageNo, filters, setFilters, data, loading, error, boundaryError, modalError, setModalError, formOpen, setFormOpen, editing, setEditing, permissionRole, setPermissionRole, danger, setDanger, grantablePermissions, actionsFor, submitForm, confirmDanger, mutate }
}

/** 渲染角色管理页。 */
export function RolesPage() {
  const state = useRolesPage()
  const [keyword, setKeyword] = useState('')
  const [enabled, setEnabled] = useState('all')
  if (state.boundaryError) throw state.boundaryError
  const pageCount = Math.max(1, Math.ceil(state.data.total / PAGE_SIZE))
  /** 应用筛选并返回第一页。 */
  const search = () => { state.setPageNo(1); state.setFilters({ keyword: keyword.trim() || undefined, enabled: enabled === 'all' ? undefined : enabled === 'true' }) }
  /** 打开空白创建表单。 */
  const openCreate = () => { state.setModalError(''); state.setEditing(null); state.setFormOpen(true) }
  /** 打开指定角色编辑表单。 */
  const openEdit = (role: SystemRole) => { state.setModalError(''); state.setEditing(role); state.setFormOpen(true) }

  return (
    <section className="flex min-h-svh flex-col gap-5 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-normal">角色管理</h1><p className="mt-1 text-sm text-muted-foreground">维护职责角色及其可解释权限来源。</p></div>{state.auth.hasPermission(PERMISSIONS.SYSTEM_ROLE_CREATE) && <Button onClick={openCreate}><Plus data-icon="inline-start" />创建角色</Button>}</header>
      <FieldGroup className="rounded-lg border p-4 md:flex-row md:items-end"><Field><FieldLabel htmlFor="role-keyword">角色关键字</FieldLabel><Input id="role-keyword" value={keyword} placeholder="角色编码或名称" onChange={(event) => setKeyword(event.target.value)} /></Field><Field><FieldLabel htmlFor="role-status">角色状态</FieldLabel><Select value={enabled} onValueChange={setEnabled}><SelectTrigger id="role-status" aria-label="角色状态"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">全部状态</SelectItem><SelectItem value="true">已启用</SelectItem><SelectItem value="false">已禁用</SelectItem></SelectGroup></SelectContent></Select></Field><Button variant="outline" onClick={search}><Search data-icon="inline-start" />查询</Button></FieldGroup>
      {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
      {state.loading ? <Skeleton className="h-80 rounded-lg" /> : <RoleTable roles={state.data.list} actionsFor={state.actionsFor} onEdit={openEdit} onPermissions={(role) => { state.setModalError(''); state.setPermissionRole(role) }} onToggleStatus={(role) => { state.setModalError(''); state.setDanger({ role, action: 'status' }) }} onDelete={(role) => { state.setModalError(''); state.setDanger({ role, action: 'delete' }) }} />}
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><span>共 {state.data.total} 条，第 {state.pageNo} / {pageCount} 页</span><div className="flex gap-2"><Button variant="outline" disabled={state.pageNo <= 1 || state.loading} onClick={() => state.setPageNo((value) => value - 1)}>上一页</Button><Button variant="outline" disabled={state.pageNo >= pageCount || state.loading} onClick={() => state.setPageNo((value) => value + 1)}>下一页</Button></div></footer>
      <RoleFormDialog open={state.formOpen} role={state.editing} error={state.modalError} onOpenChange={(open) => { state.setFormOpen(open); if (!open) { state.setEditing(null); state.setModalError('') } }} onSubmit={state.submitForm} />
      <RolePermissionsDrawer role={state.permissionRole} permissions={state.grantablePermissions} error={state.modalError} onClose={() => { state.setPermissionRole(null); state.setModalError('') }} onSubmit={(request: SystemRolePermissionsRequest) => state.mutate(() => syncRolePermissions(request), () => state.setPermissionRole(null))} />
      <RoleDangerDialog role={state.danger?.role || null} action={state.danger?.action || null} error={state.modalError} onClose={() => { state.setDanger(null); state.setModalError('') }} onConfirm={state.confirmDanger} />
    </section>
  )
}
