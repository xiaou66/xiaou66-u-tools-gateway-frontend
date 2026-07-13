/**
 * 用户 MCP Token 管理页面。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KeyRound, Plus } from 'lucide-react'
import { PERMISSIONS } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import {
  deleteMcpToken,
  disableMcpToken,
  listMcpTokenCreateOptions,
  listMcpTokens,
} from '@/features/ai-config/api/mcpTokens'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type {
  AiMcpAccessToken,
  CreatedMcpAccessToken,
  McpTokenCreateProjectOption,
} from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Segmented } from '@/shared/components/common/segmented'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { McpTokenCreateDialog, type McpTokenForm } from './components/McpTokenCreateDialog'
import { McpTokenAdminPanel } from './components/McpTokenAdminPanel'

/** MCP Token 页面视图。 */
type McpTokenView = 'mine' | 'all'

const emptyForm: McpTokenForm = {
  name: '',
}

/**
 * 渲染当前用户 MCP Token 管理页。
 */
export function McpTokensPage() {
  const auth = useAuth()
  const canManageAll = auth.hasPermission(PERMISSIONS.AI_MCP_TOKEN_MANAGE_ALL)
  const [view, setView] = useState<McpTokenView>('mine')
  const [tokens, setTokens] = useState<AiMcpAccessToken[]>([])
  const [createOptions, setCreateOptions] = useState<McpTokenCreateProjectOption[]>([])
  const [form, setForm] = useState<McpTokenForm>(emptyForm)
  const [created, setCreated] = useState<CreatedMcpAccessToken | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [error, setError] = useState('')

  const projectMap = useMemo(
    () => new Map(createOptions.map((project) => [project.id, project])),
    [createOptions],
  )
  const scenarioMap = useMemo(
    () => new Map(createOptions.flatMap((project) => project.scenarios).map((scenario) => [scenario.id, scenario])),
    [createOptions],
  )

  /** 同步当前用户 Token 与无需 RBAC 的创建选项，禁止读取后台配置接口。 */
  const loadData = useCallback(async () => {
    setError('')
    try {
      const [tokenList, options] = await Promise.all([
        listMcpTokens(),
        listMcpTokenCreateOptions(),
      ])
      setTokens(tokenList)
      setCreateOptions(options)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载 MCP Token 失败')
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  /** 使用空表单打开创建流程，避免复用上一次选择。 */
  const openCreate = () => {
    setForm(emptyForm)
    setCreated(null)
    setDialogOpen(true)
  }

  /** 关闭弹窗时清除一次性明文 Token 和未提交表单。 */
  const closeDialog = (open: boolean) => {
    setDialogOpen(open)
    if (!open) {
      setCreated(null)
      setForm(emptyForm)
    }
  }

  /** 禁用本人 Token 后重新读取服务端状态。 */
  const disableToken = async (token: AiMcpAccessToken) => {
    await disableMcpToken(token.id)
    await loadData()
  }

  /** 删除本人 Token 后重新读取服务端状态。 */
  const removeToken = async (token: AiMcpAccessToken) => {
    await deleteMcpToken(token.id)
    await loadData()
  }

  return (
    <ResourcePageShell
      title="MCP Token"
      description={view === 'mine' ? '维护当前用户用于本地 MCP 客户端连接 Gateway 的访问令牌。' : '查看全部用户 Token 的安全元数据并执行受控禁用。'}
      actions={
        view === 'mine' ? <Button onClick={openCreate}>
          <Plus data-icon="inline-start" />
          创建 Token
        </Button> : undefined
      }
    >
      {canManageAll && <div className="border-b border-border p-4"><Segmented value={view} options={[{ label: '我的 Token', value: 'mine' }, { label: '全部 Token', value: 'all' }]} onChange={setView} ariaLabel="MCP Token 管理视图" /></div>}
      {view === 'all' && canManageAll ? <McpTokenAdminPanel /> : <>
      {error && <div className="border-b border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <div className="flex flex-col gap-3 p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名称</TableHead>
              <TableHead>项目</TableHead>
              <TableHead>场景</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>过期时间</TableHead>
              <TableHead>最近使用</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tokens.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                  暂无 MCP Token。
                </TableCell>
              </TableRow>
            ) : (
              tokens.map((token) => (
                <TableRow key={token.id}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-medium">
                      <KeyRound className="size-4 text-muted-foreground" />
                      {token.name}
                    </div>
                  </TableCell>
                  <TableCell>{projectMap.get(token.projectId)?.displayName || projectMap.get(token.projectId)?.name || token.projectId}</TableCell>
                  <TableCell>{token.scenarioId ? scenarioMap.get(token.scenarioId)?.name || token.scenarioId : '默认场景'}</TableCell>
                  <TableCell>
                    <StatusBadge status={token.status} />
                  </TableCell>
                  <TableCell>{token.expiresAt || '永不过期'}</TableCell>
                  <TableCell>
                    <div className="flex flex-col text-sm">
                      <span>{token.lastUsedTime || '-'}</span>
                      <span className="text-xs text-muted-foreground">{token.lastUsedIp || '-'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={token.status !== STATUS_ENABLE}
                        onClick={() => void disableToken(token)}
                      >
                        禁用
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void removeToken(token)}>
                        删除
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground">共 {tokens.length} 条</p>
      </div>
      <McpTokenCreateDialog
        open={dialogOpen}
        form={form}
        created={created}
        projects={createOptions}
        onOpenChange={closeDialog}
        onFormChange={setForm}
        onCreated={setCreated}
        onRefresh={loadData}
      />
      </>}
    </ResourcePageShell>
  )
}
