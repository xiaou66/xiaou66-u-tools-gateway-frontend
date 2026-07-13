/**
 * 用户管理表格。
 *
 * 表格只负责展示用户与发出操作意图；权限判断和当前用户自我限制由调用方
 * 传入，避免表格自行读取认证状态形成隐式规则。
 */
import type { SystemUser } from '@/features/system-access/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'

/** 用户行允许展示的操作。 */
export type UserRowActions = {
  /** 是否允许编辑显示名称。 */
  edit: boolean
  /** 是否允许启停目标用户。 */
  status: boolean
  /** 是否允许重置目标用户密码。 */
  resetPassword: boolean
  /** 是否允许替换目标用户角色。 */
  assignRoles: boolean
}

/** 用户管理表格属性。 */
export type UserTableProps = {
  /** 当前分页用户。 */
  users: SystemUser[]
  /** 根据目标用户计算操作入口。 */
  actionsFor: (user: SystemUser) => UserRowActions
  /** 编辑显示名称。 */
  onEdit: (user: SystemUser) => void
  /** 确认启停。 */
  onToggleStatus: (user: SystemUser) => void
  /** 确认重置密码。 */
  onResetPassword: (user: SystemUser) => void
  /** 分配角色。 */
  onAssignRoles: (user: SystemUser) => void
}

/** 渲染用户管理表格。 */
export function UserTable({ users, actionsFor, onEdit, onToggleStatus, onResetPassword, onAssignRoles }: UserTableProps) {
  if (users.length === 0) {
    return (
      <Empty className="min-h-72">
        <EmptyHeader>
          <EmptyTitle>暂无用户</EmptyTitle>
          <EmptyDescription>当前筛选条件下没有用户记录。</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>用户</TableHead>
          <TableHead>状态</TableHead>
          <TableHead>角色数</TableHead>
          <TableHead>最近登录</TableHead>
          <TableHead>创建时间</TableHead>
          <TableHead className="text-right">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((item) => <UserRow key={item.id} user={item} actions={actionsFor(item)} onEdit={onEdit} onToggleStatus={onToggleStatus} onResetPassword={onResetPassword} onAssignRoles={onAssignRoles} />)}
      </TableBody>
    </Table>
  )
}

/** 单行属性保持操作组合显式，便于检查自我限制。 */
type UserRowProps = Omit<UserTableProps, 'users' | 'actionsFor'> & {
  /** 当前行用户。 */
  user: SystemUser
  /** 当前行允许操作。 */
  actions: UserRowActions
}

/** 渲染单个用户及其可执行操作。 */
function UserRow({ user, actions, onEdit, onToggleStatus, onResetPassword, onAssignRoles }: UserRowProps) {
  return (
    <TableRow>
      <TableCell>
        <div className="flex flex-col gap-1">
          <span className="font-medium">{user.displayName}</span>
          <code className="text-xs text-muted-foreground">{user.username}</code>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-2">
          <Badge variant={user.enabled ? 'default' : 'secondary'}>{user.enabled ? '已启用' : '已禁用'}</Badge>
          {user.mustChangePassword && <Badge variant="outline">待改密</Badge>}
        </div>
      </TableCell>
      <TableCell>{user.roleIds.length}</TableCell>
      <TableCell>{user.lastLoginTime || '-'}</TableCell>
      <TableCell>{user.createTime}</TableCell>
      <TableCell>
        <div className="flex flex-wrap justify-end gap-2">
          {actions.edit && <Button variant="outline" size="sm" aria-label={`编辑 ${user.username}`} onClick={() => onEdit(user)}>编辑</Button>}
          {actions.assignRoles && <Button variant="outline" size="sm" aria-label={`分配 ${user.username} 角色`} onClick={() => onAssignRoles(user)}>分配角色</Button>}
          {actions.resetPassword && <Button variant="ghost" size="sm" aria-label={`重置 ${user.username} 密码`} onClick={() => onResetPassword(user)}>重置密码</Button>}
          {actions.status && <Button variant="ghost" size="sm" aria-label={`${user.enabled ? '禁用' : '启用'} ${user.username}`} onClick={() => onToggleStatus(user)}>{user.enabled ? '禁用' : '启用'}</Button>}
        </div>
      </TableCell>
    </TableRow>
  )
}
