/**
 * 角色管理弹窗与权限抽屉。
 *
 * 角色资料、危险操作和权限集合分别使用适合的 shadcn 组件；权限抽屉仅接收
 * 当前操作者可授予目录，避免不可授予权限进入 Checkbox 状态。
 */
import { useEffect, useState } from 'react'
import type { PermissionDomainGroup } from '@/features/system-access/permissionCatalog'
import { groupPermissions } from '@/features/system-access/permissionCatalog'
import type { SystemPermission, SystemRole, SystemRoleCreateRequest, SystemRolePermissionsRequest } from '@/features/system-access/types'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'

/** 角色资料弹窗属性。 */
export type RoleFormDialogProps = {
  /** 是否处于创建状态。 */ open: boolean
  /** 编辑目标，为空时创建角色。 */ role: SystemRole | null
  /** 关闭或打开弹窗。 */ onOpenChange: (open: boolean) => void
  /** 提交创建字段或编辑资料。 */ onSubmit: (form: SystemRoleCreateRequest) => Promise<void>
  /** 当前资料写入失败消息。 */ error: string
}

/** 角色表单初始值。 */
const EMPTY_FORM: SystemRoleCreateRequest = { code: '', name: '', description: '', enabled: true }

/** 渲染角色创建与资料编辑弹窗。 */
export function RoleFormDialog({ open, role, error, onOpenChange, onSubmit }: RoleFormDialogProps) {
  const [form, setForm] = useState<SystemRoleCreateRequest>(EMPTY_FORM)
  useEffect(() => {
    setForm(role ? { code: role.code, name: role.name, description: role.description, enabled: role.enabled } : EMPTY_FORM)
  }, [open, role])

  /** 提交受浏览器必填约束的角色表单。 */
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>{role ? `编辑角色 ${role.code}` : '创建角色'}</DialogTitle><DialogDescription>{role ? '角色编码创建后不可修改。' : '创建自定义角色后可单独配置权限。'}</DialogDescription></DialogHeader>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <form className="flex flex-col gap-5" onSubmit={(event) => void submit(event)}>
          <FieldGroup>
            {!role && <Field><FieldLabel htmlFor="role-code">角色编码</FieldLabel><Input id="role-code" required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></Field>}
            <Field><FieldLabel htmlFor="role-name">角色名称</FieldLabel><Input id="role-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field><FieldLabel htmlFor="role-description">职责说明</FieldLabel><Textarea id="role-description" value={form.description || ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
            {!role && <Field orientation="horizontal"><Checkbox id="role-enabled" checked={form.enabled} onCheckedChange={(checked) => setForm({ ...form, enabled: checked === true })} /><FieldLabel htmlFor="role-enabled">立即启用</FieldLabel></Field>}
          </FieldGroup>
          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button><Button type="submit">{role ? '保存角色' : '确认创建'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** 角色权限抽屉属性。 */
export type RolePermissionsDrawerProps = {
  /** 当前配置目标。 */ role: SystemRole | null
  /** 当前操作者实时可授予的权限目录。 */ permissions: SystemPermission[]
  /** 关闭抽屉。 */ onClose: () => void
  /** 提交整体权限集合。 */ onSubmit: (request: SystemRolePermissionsRequest) => Promise<void>
  /** 当前权限替换失败消息。 */ error: string
}

/** 渲染按中文领域与资源分组的权限 Checkbox 抽屉。 */
export function RolePermissionsDrawer({ role, permissions, error, onClose, onSubmit }: RolePermissionsDrawerProps) {
  const [permissionIds, setPermissionIds] = useState<number[]>([])
  const groups = groupPermissions(permissions)
  useEffect(() => {
    const allowedIds = new Set(permissions.map((permission) => permission.id))
    setPermissionIds((role?.permissionIds || []).filter((id) => allowedIds.has(id)))
  }, [permissions, role])

  /** 提交权限集合与打开抽屉时读取的授权版本。 */
  const submit = async () => {
    if (!role) return
    await onSubmit({ id: role.id, authorizationVersion: role.authorizationVersion, permissionIds })
  }

  return (
    <Drawer open={Boolean(role)} onOpenChange={(open) => { if (!open) onClose() }}>
      <DrawerContent>
        <DrawerHeader><DrawerTitle>配置角色权限</DrawerTitle><DrawerDescription>仅展示当前操作者可授予的权限，保存时整体替换角色权限集合。</DrawerDescription></DrawerHeader>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">{error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{groups.map((group) => <PermissionDomainCheckboxes key={group.domain} group={group} selected={permissionIds} onChange={setPermissionIds} />)}</div>
        <DrawerFooter><div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={() => void submit()}>保存权限</Button></div></DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

/** 单个权限领域复选框属性。 */
type PermissionDomainCheckboxesProps = { /** 权限领域。 */ group: PermissionDomainGroup; /** 已选权限 ID。 */ selected: number[]; /** 集合变化。 */ onChange: (ids: number[]) => void }

/** 渲染一个领域内按资源划分的权限复选框。 */
function PermissionDomainCheckboxes({ group, selected, onChange }: PermissionDomainCheckboxesProps) {
  return (
    <FieldSet><FieldLegend>{group.label}</FieldLegend>{group.resources.map((resource) => <section key={resource.resource} className="flex flex-col gap-3"><h3 className="text-sm font-medium text-muted-foreground">{resource.label}</h3>{resource.permissions.map((permission) => <Field key={permission.id} orientation="horizontal"><Checkbox id={`permission-${permission.id}`} checked={selected.includes(permission.id)} onCheckedChange={(checked) => onChange(toggleId(selected, permission.id, checked === true))} /><FieldContent><FieldLabel htmlFor={`permission-${permission.id}`}><FieldTitle>{permission.name}</FieldTitle></FieldLabel><FieldDescription>{permission.description}<code className="mt-1 block text-xs">{permission.code}</code></FieldDescription></FieldContent></Field>)}</section>)}</FieldSet>
  )
}

/** 角色危险操作确认属性。 */
export type RoleDangerDialogProps = { /** 操作目标。 */ role: SystemRole | null; /** 操作类型。 */ action: 'status' | 'delete' | null; /** 当前危险操作失败消息。 */ error: string; /** 关闭确认。 */ onClose: () => void; /** 执行确认操作。 */ onConfirm: () => Promise<void> }

/** 对角色启停和删除提供二次确认。 */
export function RoleDangerDialog({ role, action, error, onClose, onConfirm }: RoleDangerDialogProps) {
  const verb = action === 'delete' ? '删除' : role?.enabled ? '禁用' : '启用'
  return (
    <AlertDialog open={Boolean(role && action)} onOpenChange={(open) => { if (!open) onClose() }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>确认{verb}角色？</AlertDialogTitle><AlertDialogDescription>{action === 'delete' ? '角色删除后无法恢复，仅已禁用且无关联用户的自定义角色可删除。' : `${verb}后将${verb === '禁用' ? '立即停止' : '重新开始'}贡献权限，用户关系保持不变。`}</AlertDialogDescription></AlertDialogHeader>{error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}<AlertDialogFooter><AlertDialogCancel>取消</AlertDialogCancel><AlertDialogAction variant={verb === '启用' ? 'default' : 'destructive'} onClick={(event) => { event.preventDefault(); void onConfirm() }}>确认{verb}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  )
}

/** 切换权限 ID 集合中的单项。 */
function toggleId(ids: number[], id: number, checked: boolean): number[] {
  return checked ? [...ids, id] : ids.filter((item) => item !== id)
}
