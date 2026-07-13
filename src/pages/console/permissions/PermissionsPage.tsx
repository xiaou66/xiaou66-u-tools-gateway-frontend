/**
 * 只读权限目录页面。
 *
 * 权限由数据库迁移预置，页面只按中文领域与资源展示稳定目录，不提供任何
 * 在线写入口，避免管理数据偏离代码鉴权点。
 */
import { useEffect, useState } from 'react'
import { listPermissions } from '@/features/system-access/api/permissions'
import { groupPermissions, type PermissionDomainGroup } from '@/features/system-access/permissionCatalog'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Badge } from '@/shared/components/ui/badge'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/components/ui/empty'
import { Skeleton } from '@/shared/components/ui/skeleton'

/** 第一版权限动作的中文操作文案。 */
const ACTION_LABELS: Record<string, string> = {
  read: '查看',
  create: '创建',
  update: '更新',
  delete: '删除',
  'update-status': '启用或禁用',
  'reset-password': '重置密码',
  'assign-role': '分配角色',
  'assign-permission': '分配权限',
  clear: '清空',
  'assign-scenario': '配置场景',
  'assign-capability': '配置能力',
  import: '导入',
  edit: '编辑',
  'check-update': '检查更新',
  'apply-update': '应用更新',
  publish: '发布',
  rollback: '回滚',
  'assign-resource': '配置资源',
  sync: '同步',
  'manage-all': '管理全部',
  prepare: '执行准备',
}

/** 渲染固定权限目录。 */
export function PermissionsPage() {
  const [groups, setGroups] = useState<PermissionDomainGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    void listPermissions()
      .then((items) => setGroups(groupPermissions(items)))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '加载权限目录失败'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="flex min-h-svh flex-col gap-5 p-6">
      <header><h1 className="text-2xl font-semibold tracking-normal">权限目录</h1><p className="mt-1 text-sm text-muted-foreground">查看系统固定权限及其业务含义。</p></header>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {loading && <Skeleton className="h-80 rounded-lg" />}
      {!loading && groups.length === 0 && <Empty className="min-h-72"><EmptyHeader><EmptyTitle>暂无权限</EmptyTitle><EmptyDescription>系统尚未预置权限目录。</EmptyDescription></EmptyHeader></Empty>}
      {!loading && groups.map((group) => <PermissionDomain key={group.domain} group={group} />)}
    </section>
  )
}

/** 权限领域区段属性。 */
type PermissionDomainProps = { /** 当前领域分组。 */ group: PermissionDomainGroup }

/** 渲染领域及其资源权限列表。 */
function PermissionDomain({ group }: PermissionDomainProps) {
  return (
    <section className="border-t pt-4">
      <h2 className="text-lg font-semibold">{group.label}</h2>
      <div className="mt-4 flex flex-col gap-6">
        {group.resources.map((resource) => (
          <section key={resource.resource}>
            <h3 className="text-sm font-medium text-muted-foreground">{resource.label}</h3>
            <div className="mt-2 grid gap-2 lg:grid-cols-2">
              {resource.permissions.map((permission) => (
                <article key={permission.id} className="flex items-start justify-between gap-4 rounded-lg border p-3">
                  <div className="min-w-0"><h4 className="text-sm font-medium">{permission.name}</h4><p className="mt-1 text-sm text-muted-foreground">{permission.description}</p><code className="mt-2 block text-xs text-muted-foreground">{permission.code}</code></div>
                  <div className="flex shrink-0 flex-col items-end gap-1"><Badge variant="outline">{actionLabel(permission.action)}</Badge><code className="text-xs text-muted-foreground">{permission.action}</code></div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}

/** 获取已登记权限动作的中文文案，未知动作必须在开发阶段显式暴露。 */
function actionLabel(action: string): string {
  const label = ACTION_LABELS[action]
  if (!label) throw new Error(`未登记的权限动作: ${action}`)
  return label
}
