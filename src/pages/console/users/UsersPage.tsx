/**
 * 用户管理页面。
 *
 * 页面编排用户分页、资料维护和安全操作；当前用户的禁用、密码重置和角色
 * 修改入口在渲染前即被排除，服务端继续承担最终安全校验。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/useAuth'
import { PERMISSIONS } from '@/features/auth/permissions'
import { pageRoles } from '@/features/system-access/api/roles'
import { assignUserRoles, createUser, pageUsers, resetUserPassword, updateUser, updateUserStatus } from '@/features/system-access/api/users'
import type { SystemRole, SystemUser, SystemUserCreateRequest, SystemUserRolesRequest } from '@/features/system-access/types'
import { ApiError, type PageResult } from '@/shared/api/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { AssignRolesDialog, CreateUserDialog, EditUserDialog, TemporaryPasswordDialog, UserDangerDialog } from './components/UserDialogs'
import { UserTable, type UserRowActions } from './components/UserTable'

/** 用户列表固定分页大小。 */
const PAGE_SIZE = 20
/** 角色选项使用后端允许的最大分页大小，仍会继续读取后续页。 */
const ROLE_OPTION_PAGE_SIZE = 100
/** 高风险角色的稳定后端编码。 */
const SUPER_ADMIN_ROLE = 'super_admin'

/** 页面提交后的用户筛选。 */
type UserFilters = {
  /** 用户名或显示名称关键字。 */
  keyword?: string
  /** 启用状态；未设置时查询全部状态。 */
  enabled?: boolean
}

/** 危险操作状态。 */
type DangerState = {
  /** 当前操作用户。 */
  user: SystemUser
  /** 需要二次确认的操作类型。 */
  action: 'status' | 'reset-password'
} | null

/** 汇总用户页状态与服务端动作，保持渲染组件只负责编排。 */
function useUsersPage() {
  const auth = useAuth()
  const [pageNo, setPageNo] = useState(1)
  const [filters, setFilters] = useState<UserFilters>({})
  const [data, setData] = useState<PageResult<SystemUser>>({ list: [], total: 0 })
  const [roles, setRoles] = useState<SystemRole[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [boundaryError, setBoundaryError] = useState<TypeError | null>(null)
  const [modalError, setModalError] = useState('')
  const [rolesReady, setRolesReady] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<SystemUser | null>(null)
  const [assigning, setAssigning] = useState<SystemUser | null>(null)
  const [danger, setDanger] = useState<DangerState>(null)
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null)
  const canReadRoles = auth.hasPermission(PERMISSIONS.SYSTEM_ROLE_READ)
  const canCreate = auth.hasPermission(PERMISSIONS.SYSTEM_USER_CREATE)
  const canAssignRoles = auth.hasPermission(PERMISSIONS.SYSTEM_USER_ASSIGN_ROLE)
  const needsRoleOptions = canReadRoles && (canCreate || canAssignRoles)

  /** 将违反 API Error 契约的拒绝转交 React 错误边界。 */
  const apiErrorMessage = useCallback((reason: unknown): string | null => {
    if (reason instanceof Error) return reason.message
    setBoundaryError(new TypeError('用户管理 API 边界收到非 Error 异常'))
    return null
  }, [])

  /** 读取当前用户分页，错误必须在页面可见。 */
  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageUsers({ pageNo, pageSize: PAGE_SIZE, ...filters }))
    } catch (reason) {
      const message = apiErrorMessage(reason)
      if (message !== null) setError(message)
    } finally {
      setLoading(false)
    }
  }, [apiErrorMessage, filters, pageNo])

  useEffect(() => { void loadUsers() }, [loadUsers])
  useEffect(() => {
    if (!needsRoleOptions) return
    void loadAllRoleOptions()
      .then((nextRoles) => { setRoles(nextRoles); setRolesReady(true) })
      .catch((reason: unknown) => {
        const message = apiErrorMessage(reason)
        if (message !== null) setError(message)
      })
  }, [apiErrorMessage, needsRoleOptions])

  /** 统一执行普通变更并刷新分页。 */
  const mutate = async (operation: () => Promise<unknown>, close: () => void) => {
    setError('')
    setModalError('')
    try {
      await operation()
      close()
      await loadUsers()
      toast.success('用户信息已更新')
    } catch (reason) {
      const message = apiErrorMessage(reason)
      if (message === null) return
      if (reason instanceof ApiError && reason.code === 409) {
        close()
        await loadUsers()
        setError(message)
        return
      }
      setModalError(message)
    }
  }

  /** 创建用户后切换到只展示一次的临时密码结果。 */
  const submitCreate = async (request: SystemUserCreateRequest) => {
    setError('')
    setModalError('')
    try {
      const result = await createUser(request)
      setCreateOpen(false)
      setTemporaryPassword(result.temporaryPassword)
      await loadUsers()
      toast.success('用户已创建')
    } catch (reason) {
      const message = apiErrorMessage(reason)
      if (message !== null) setModalError(message)
    }
  }

  /** 执行已确认的启停或密码重置。 */
  const confirmDanger = async () => {
    if (!danger) return
    if (danger.action === 'status') {
      await mutate(() => updateUserStatus({ id: danger.user.id, enabled: !danger.user.enabled }), () => setDanger(null))
      return
    }
    setError('')
    setModalError('')
    try {
      const result = await resetUserPassword(danger.user.id)
      setDanger(null)
      setTemporaryPassword(result.temporaryPassword)
      await loadUsers()
      toast.success('密码已重置')
    } catch (reason) {
      const message = apiErrorMessage(reason)
      if (message !== null) setModalError(message)
    }
  }

  /** 非超级管理员不能选择超级管理员角色。 */
  const assignableRoles = useMemo(() => {
    if (!canReadRoles) return []
    return auth.identity?.roles.includes(SUPER_ADMIN_ROLE) ? roles : roles.filter((role) => role.code !== SUPER_ADMIN_ROLE)
  }, [auth.identity?.roles, canReadRoles, roles])

  /** 当前用户危险操作始终不可见，其余操作仍按权限码裁剪。 */
  const actionsFor = (user: SystemUser): UserRowActions => {
    const isSelf = user.id === auth.identity?.user.id
    return {
      edit: auth.hasPermission(PERMISSIONS.SYSTEM_USER_UPDATE),
      status: !isSelf && auth.hasPermission(PERMISSIONS.SYSTEM_USER_UPDATE_STATUS),
      resetPassword: !isSelf && auth.hasPermission(PERMISSIONS.SYSTEM_USER_RESET_PASSWORD),
      assignRoles: !isSelf && canReadRoles && canAssignRoles && rolesReady,
    }
  }

  return { auth, pageNo, setPageNo, filters, setFilters, data, loading, error, boundaryError, modalError, setModalError, createOpen, setCreateOpen, editing, setEditing, assigning, setAssigning, danger, setDanger, temporaryPassword, setTemporaryPassword, assignableRoles, actionsFor, submitCreate, confirmDanger, mutate }
}

/** 渲染用户分页管理页。 */
export function UsersPage() {
  const state = useUsersPage()
  const [keyword, setKeyword] = useState('')
  const [enabled, setEnabled] = useState('all')
  if (state.boundaryError) throw state.boundaryError
  const pageCount = Math.max(1, Math.ceil(state.data.total / PAGE_SIZE))

  /** 应用筛选时回到第一页。 */
  const search = () => {
    state.setPageNo(1)
    state.setFilters({ keyword: keyword.trim() || undefined, enabled: enabled === 'all' ? undefined : enabled === 'true' })
  }

  return (
    <section className="flex min-h-svh flex-col gap-5 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-normal">用户管理</h1><p className="mt-1 text-sm text-muted-foreground">维护内部账号、状态和角色来源。</p></div>{state.auth.hasPermission(PERMISSIONS.SYSTEM_USER_CREATE) && <Button onClick={() => { state.setModalError(''); state.setCreateOpen(true) }}><Plus data-icon="inline-start" />创建用户</Button>}</header>
      <FieldGroup className="rounded-lg border p-4 md:flex-row md:items-end">
        <Field><FieldLabel htmlFor="user-keyword">用户关键字</FieldLabel><Input id="user-keyword" value={keyword} placeholder="用户名或显示名称" onChange={(event) => setKeyword(event.target.value)} /></Field>
        <Field><FieldLabel htmlFor="user-status">用户状态</FieldLabel><Select value={enabled} onValueChange={setEnabled}><SelectTrigger id="user-status" aria-label="用户状态"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">全部状态</SelectItem><SelectItem value="true">已启用</SelectItem><SelectItem value="false">已禁用</SelectItem></SelectGroup></SelectContent></Select></Field>
        <Button variant="outline" onClick={search}><Search data-icon="inline-start" />查询</Button>
      </FieldGroup>
      {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
      {state.loading ? <Skeleton className="h-80 rounded-lg" /> : <UserTable users={state.data.list} actionsFor={state.actionsFor} onEdit={(user) => { state.setModalError(''); state.setEditing(user) }} onAssignRoles={(user) => { state.setModalError(''); state.setAssigning(user) }} onToggleStatus={(user) => { state.setModalError(''); state.setDanger({ user, action: 'status' }) }} onResetPassword={(user) => { state.setModalError(''); state.setDanger({ user, action: 'reset-password' }) }} />}
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><span>共 {state.data.total} 条，第 {state.pageNo} / {pageCount} 页</span><div className="flex gap-2"><Button variant="outline" disabled={state.pageNo <= 1 || state.loading} onClick={() => state.setPageNo((value) => value - 1)}>上一页</Button><Button variant="outline" disabled={state.pageNo >= pageCount || state.loading} onClick={() => state.setPageNo((value) => value + 1)}>下一页</Button></div></footer>
      <CreateUserDialog open={state.createOpen} roles={state.assignableRoles} error={state.modalError} onOpenChange={(open) => { state.setCreateOpen(open); if (!open) state.setModalError('') }} onSubmit={state.submitCreate} />
      <EditUserDialog user={state.editing} error={state.modalError} onClose={() => { state.setEditing(null); state.setModalError('') }} onSubmit={async (displayName) => { if (state.editing) await state.mutate(() => updateUser({ id: state.editing!.id, displayName }), () => state.setEditing(null)) }} />
      <AssignRolesDialog user={state.assigning} roles={state.assignableRoles} error={state.modalError} onClose={() => { state.setAssigning(null); state.setModalError('') }} onSubmit={(request: SystemUserRolesRequest) => state.mutate(() => assignUserRoles(request), () => state.setAssigning(null))} />
      <UserDangerDialog user={state.danger?.user || null} action={state.danger?.action || null} error={state.modalError} onClose={() => { state.setDanger(null); state.setModalError('') }} onConfirm={state.confirmDanger} />
      <TemporaryPasswordDialog password={state.temporaryPassword} onClose={() => state.setTemporaryPassword(null)} />
    </section>
  )
}

/** 分页读取全部角色选项，避免多角色分配遗漏后续页。 */
async function loadAllRoleOptions(): Promise<SystemRole[]> {
  const firstPage = await pageRoles({ pageNo: 1, pageSize: ROLE_OPTION_PAGE_SIZE })
  const roles = [...firstPage.list]
  let pageNo = 2
  while (roles.length < firstPage.total) {
    const page = await pageRoles({ pageNo, pageSize: ROLE_OPTION_PAGE_SIZE })
    if (page.list.length === 0) {
      throw new Error('角色分页总数与列表数据不一致')
    }
    roles.push(...page.list)
    pageNo += 1
  }
  return roles
}
