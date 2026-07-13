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
                  <Badge variant="outline">{permission.action}</Badge>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}
