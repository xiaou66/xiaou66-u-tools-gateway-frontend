/**
 * 角色管理表格。
 *
 * 内置保护和删除前置条件在操作入口处明确呈现；服务端仍会重复校验，前端
 * 禁用态只用于避免管理员发起必然失败的请求。
 */
import type { SystemRole } from '@/features/system-access/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/** 角色行允许操作。 */
export type RoleRowActions = {
  /** 编辑资料。 */
  edit: boolean
  /** 启停角色。 */
  status: boolean
  /** 删除角色。 */
  delete: boolean
  /** 展示配置权限入口。 */
  permissions: boolean
  /** 现有权限超出操作者可授予集合。 */
  permissionsBlocked: boolean
}

/** 角色表格属性。 */
export type RoleTableProps = {
  /** 当前分页角色。 */ roles: SystemRole[]
  /** 计算当前行操作。 */ actionsFor: (role: SystemRole) => RoleRowActions
  /** 编辑角色。 */ onEdit: (role: SystemRole) => void
  /** 启停角色。 */ onToggleStatus: (role: SystemRole) => void
  /** 删除角色。 */ onDelete: (role: SystemRole) => void
  /** 配置权限。 */ onPermissions: (role: SystemRole) => void
}

/** 渲染角色管理表格。 */
export function RoleTable({ roles, actionsFor, onEdit, onToggleStatus, onDelete, onPermissions }: RoleTableProps) {
  if (roles.length === 0) return <Empty className="min-h-72"><EmptyHeader><EmptyTitle>暂无角色</EmptyTitle><EmptyDescription>当前筛选条件下没有角色记录。</EmptyDescription></EmptyHeader></Empty>
  return (
    <Table><TableHeader><TableRow><TableHead>角色</TableHead><TableHead>状态</TableHead><TableHead>用户数</TableHead><TableHead>权限数</TableHead><TableHead className="text-right">操作</TableHead></TableRow></TableHeader>
      <TableBody>{roles.map((role) => <RoleRow key={role.id} role={role} actions={actionsFor(role)} onEdit={onEdit} onToggleStatus={onToggleStatus} onDelete={onDelete} onPermissions={onPermissions} />)}</TableBody>
    </Table>
  )
}

/** 单个角色行属性。 */
type RoleRowProps = Omit<RoleTableProps, 'roles' | 'actionsFor'> & { /** 当前角色。 */ role: SystemRole; /** 当前行操作。 */ actions: RoleRowActions }

/** 渲染单个角色及约束后的操作。 */
function RoleRow({ role, actions, onEdit, onToggleStatus, onDelete, onPermissions }: RoleRowProps) {
  const deleteBlocked = role.enabled || role.userCount > 0
  return (
    <TableRow><TableCell><div className="flex flex-col gap-1"><span className="font-medium">{role.name}</span><code className="text-xs text-muted-foreground">{role.code}</code><span className="text-xs text-muted-foreground">{role.description || '-'}</span></div></TableCell>
      <TableCell><div className="flex gap-2"><Badge variant={role.enabled ? 'default' : 'secondary'}>{role.enabled ? '已启用' : '已禁用'}</Badge>{role.builtIn && <Badge variant="outline">内置</Badge>}</div></TableCell>
      <TableCell>{role.userCount}</TableCell><TableCell>{role.permissionCount}</TableCell>
      <TableCell><div className="flex flex-wrap justify-end gap-2">{actions.edit && <Button variant="outline" size="sm" aria-label={`编辑 ${role.code}`} onClick={() => onEdit(role)}>编辑</Button>}{actions.permissions && <Button variant="outline" size="sm" aria-label={`配置 ${role.code} 权限`} disabled={actions.permissionsBlocked} title={actions.permissionsBlocked ? '角色包含当前用户不可授予的权限，无法配置' : undefined} onClick={() => onPermissions(role)}>配置权限</Button>}{actions.status && <Button variant="ghost" size="sm" aria-label={`${role.enabled ? '禁用' : '启用'} ${role.code}`} onClick={() => onToggleStatus(role)}>{role.enabled ? '禁用' : '启用'}</Button>}{actions.delete && <Button variant="ghost" size="sm" aria-label={`删除 ${role.code}`} disabled={deleteBlocked} title={deleteBlocked ? '仅可删除已禁用且无关联用户的角色' : undefined} onClick={() => onDelete(role)}>删除</Button>}</div></TableCell>
    </TableRow>
  )
}
