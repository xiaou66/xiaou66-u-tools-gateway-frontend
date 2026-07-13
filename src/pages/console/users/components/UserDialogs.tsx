/**
 * 用户管理弹窗集合。
 *
 * 该文件承载创建、资料编辑、角色替换、危险确认和临时密码展示；临时密码
 * 状态只由页面内存持有，关闭后立即丢弃，避免任何持久化回显。
 */
import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import type { SystemRole, SystemUser, SystemUserCreateRequest, SystemUserRolesRequest } from '@/features/system-access/types'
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
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

/** 触发当前密码二次认证的角色编码。 */
const SUPER_ADMIN_ROLE = 'super_admin'

/** 用户创建弹窗属性。 */
export type CreateUserDialogProps = {
  /** 弹窗是否打开。 */
  open: boolean
  /** 当前操作者可分配的角色。 */
  roles: SystemRole[]
  /** 关闭或打开弹窗。 */
  onOpenChange: (open: boolean) => void
  /** 提交完整创建请求。 */
  onSubmit: (request: SystemUserCreateRequest) => Promise<void>
  /** 当前创建失败消息。 */
  error: string
}

/** 用户创建表单的初始状态。 */
const EMPTY_CREATE_FORM: SystemUserCreateRequest = { username: '', displayName: '', enabled: true, roleIds: [] }

/** 渲染用户创建弹窗。 */
export function CreateUserDialog({ open, roles, error, onOpenChange, onSubmit }: CreateUserDialogProps) {
  const [form, setForm] = useState<SystemUserCreateRequest>(EMPTY_CREATE_FORM)
  useEffect(() => { if (open) setForm(EMPTY_CREATE_FORM) }, [open])
  const needsPassword = selectedSuperAdminChanged([], form.roleIds, roles)

  /** 提交浏览器表单并保留服务端校验结果。 */
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onSubmit(compactPassword(form, needsPassword))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>创建用户</DialogTitle><DialogDescription>用户名创建后不可修改，临时密码只展示一次。</DialogDescription></DialogHeader>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <form className="flex flex-col gap-5" onSubmit={(event) => void submit(event)}>
          <FieldGroup>
            <Field><FieldLabel htmlFor="create-username">用户名</FieldLabel><Input id="create-username" required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></Field>
            <Field><FieldLabel htmlFor="create-display-name">显示名称</FieldLabel><Input id="create-display-name" required value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} /></Field>
            <Field orientation="horizontal"><Checkbox id="create-enabled" checked={form.enabled} onCheckedChange={(checked) => setForm({ ...form, enabled: checked === true })} /><FieldLabel htmlFor="create-enabled">立即启用</FieldLabel></Field>
            <RoleCheckboxes roles={roles} selected={form.roleIds} onChange={(roleIds) => setForm({ ...form, roleIds })} />
            {needsPassword && <Field><FieldLabel htmlFor="create-current-password">当前密码</FieldLabel><Input id="create-current-password" type="password" required value={form.currentPassword || ''} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} /><FieldDescription>授予超级管理员角色需要二次认证。</FieldDescription></Field>}
          </FieldGroup>
          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button><Button type="submit">确认创建</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** 用户资料编辑弹窗属性。 */
export type EditUserDialogProps = {
  /** 当前编辑目标。 */
  user: SystemUser | null
  /** 关闭弹窗。 */
  onClose: () => void
  /** 保存显示名称。 */
  onSubmit: (displayName: string) => Promise<void>
  /** 当前资料保存失败消息。 */
  error: string
}

/** 渲染只允许修改显示名称的用户资料弹窗。 */
export function EditUserDialog({ user, error, onClose, onSubmit }: EditUserDialogProps) {
  const [displayName, setDisplayName] = useState('')
  useEffect(() => setDisplayName(user?.displayName || ''), [user])
  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>编辑用户资料</DialogTitle><DialogDescription>用户名保持稳定，只能维护显示名称。</DialogDescription></DialogHeader>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <FieldGroup><Field><FieldLabel htmlFor="edit-display-name">显示名称</FieldLabel><Input id="edit-display-name" required value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></Field></FieldGroup>
        <DialogFooter><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={() => void onSubmit(displayName)}>保存资料</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** 用户角色替换弹窗属性。 */
export type AssignRolesDialogProps = {
  /** 当前角色分配目标。 */
  user: SystemUser | null
  /** 当前操作者可分配的角色。 */
  roles: SystemRole[]
  /** 关闭弹窗。 */
  onClose: () => void
  /** 提交整体角色集合。 */
  onSubmit: (request: SystemUserRolesRequest) => Promise<void>
  /** 当前角色替换失败消息。 */
  error: string
}

/** 渲染多角色整体替换弹窗。 */
export function AssignRolesDialog({ user, roles, error, onClose, onSubmit }: AssignRolesDialogProps) {
  const [roleIds, setRoleIds] = useState<number[]>([])
  const [currentPassword, setCurrentPassword] = useState('')
  useEffect(() => { setRoleIds(user?.roleIds || []); setCurrentPassword('') }, [user])
  const needsPassword = selectedSuperAdminChanged(user?.roleIds || [], roleIds, roles)

  /** 提交角色集合与打开弹窗时读取的授权版本。 */
  const submit = async () => {
    if (!user) return
    const request: SystemUserRolesRequest = { id: user.id, authorizationVersion: user.authorizationVersion, roleIds }
    if (needsPassword) request.currentPassword = currentPassword
    await onSubmit(request)
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>分配用户角色</DialogTitle><DialogDescription>保存时整体替换角色集合，并校验授权版本。</DialogDescription></DialogHeader>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <FieldGroup>
          <RoleCheckboxes roles={roles} selected={roleIds} onChange={setRoleIds} />
          {needsPassword && <Field><FieldLabel htmlFor="assign-current-password">当前密码</FieldLabel><Input id="assign-current-password" type="password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /><FieldDescription>超级管理员角色变化需要二次认证。</FieldDescription></Field>}
        </FieldGroup>
        <DialogFooter><Button variant="outline" onClick={onClose}>取消</Button><Button disabled={needsPassword && !currentPassword} onClick={() => void submit()}>保存角色</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** 角色复选框组属性。 */
type RoleCheckboxesProps = {
  /** 可选角色。 */
  roles: SystemRole[]
  /** 已选角色 ID。 */
  selected: number[]
  /** 角色集合变化。 */
  onChange: (ids: number[]) => void
}

/** 使用 FieldSet 呈现可组合的多角色集合。 */
function RoleCheckboxes({ roles, selected, onChange }: RoleCheckboxesProps) {
  return (
    <FieldSet>
      <FieldLegend variant="label">角色</FieldLegend>
      {roles.map((role) => (
        <Field key={role.id} orientation="horizontal" data-disabled={!role.enabled}>
          <Checkbox id={`role-${role.id}`} checked={selected.includes(role.id)} disabled={!role.enabled} onCheckedChange={(checked) => onChange(toggleId(selected, role.id, checked === true))} />
          <FieldContent><FieldLabel htmlFor={`role-${role.id}`}>{role.name}</FieldLabel><FieldDescription>{role.description || role.code}</FieldDescription></FieldContent>
        </Field>
      ))}
    </FieldSet>
  )
}

/** 危险用户操作确认属性。 */
export type UserDangerDialogProps = {
  /** 待确认用户。 */
  user: SystemUser | null
  /** 操作类型。 */
  action: 'status' | 'reset-password' | null
  /** 关闭确认。 */
  onClose: () => void
  /** 确认执行。 */
  onConfirm: () => Promise<void>
  /** 当前危险操作失败消息。 */
  error: string
}

/** 对启停与密码重置提供不可跳过的二次确认。 */
export function UserDangerDialog({ user, action, error, onClose, onConfirm }: UserDangerDialogProps) {
  const isReset = action === 'reset-password'
  const verb = isReset ? '重置' : user?.enabled ? '禁用' : '启用'
  return (
    <AlertDialog open={Boolean(user && action)} onOpenChange={(open) => { if (!open) onClose() }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>确认{verb}{isReset ? '密码' : '用户'}？</AlertDialogTitle><AlertDialogDescription>{isReset ? '重置后目标用户的全部控制台登录态将失效，MCP Token 不受影响。' : `将${verb}用户 ${user?.username || ''}。`}</AlertDialogDescription></AlertDialogHeader>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <AlertDialogFooter><AlertDialogCancel>取消</AlertDialogCancel><AlertDialogAction variant={verb === '启用' ? 'default' : 'destructive'} onClick={(event) => { event.preventDefault(); void onConfirm() }}>确认{verb}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** 一次性临时密码弹窗属性。 */
export type TemporaryPasswordDialogProps = {
  /** 只存在于当前内存响应的临时密码。 */
  password: string | null
  /** 关闭并销毁明文。 */
  onClose: () => void
}

/** 展示并复制一次性临时密码。 */
export function TemporaryPasswordDialog({ password, onClose }: TemporaryPasswordDialogProps) {
  return (
    <Dialog open={Boolean(password)} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>临时密码</DialogTitle><DialogDescription>该密码只展示一次，关闭后无法再次查看。</DialogDescription></DialogHeader>
        <div className="rounded-lg border bg-muted/40 p-4 font-mono text-base break-all">{password}</div>
        <DialogFooter><Button variant="outline" aria-label="复制临时密码" onClick={() => { if (password) void navigator.clipboard.writeText(password) }}><Copy data-icon="inline-start" />复制</Button><Button aria-label="关闭临时密码" onClick={onClose}>我已记录</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** 切换集合中的单个数字 ID。 */
function toggleId(ids: number[], id: number, checked: boolean): number[] {
  return checked ? [...ids, id] : ids.filter((item) => item !== id)
}

/** 判断本次选择是否改变超级管理员角色。 */
function selectedSuperAdminChanged(before: number[], after: number[], roles: SystemRole[]): boolean {
  const superAdmin = roles.find((role) => role.code === SUPER_ADMIN_ROLE)
  return Boolean(superAdmin && before.includes(superAdmin.id) !== after.includes(superAdmin.id))
}

/** 未涉及超级管理员角色时移除无意义的二次认证字段。 */
function compactPassword(request: SystemUserCreateRequest, keepPassword: boolean): SystemUserCreateRequest {
  if (keepPassword) return request
  const { currentPassword: _currentPassword, ...result } = request
  return result
}
