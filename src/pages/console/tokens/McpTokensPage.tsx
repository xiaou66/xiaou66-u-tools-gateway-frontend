/**
 * 用户 MCP Token 管理页面。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KeyRound, Plus } from 'lucide-react'
import { pageProjects } from '@/features/ai-config/api/projects'
import { pageScenarios } from '@/features/ai-config/api/scenarios'
import { listProjectScenarioRelations } from '@/features/ai-config/api/relations'
import { deleteMcpToken, disableMcpToken, listMcpTokens } from '@/features/ai-config/api/mcpTokens'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiMcpAccessToken, AiProject, AiScenario, CreatedMcpAccessToken } from '@/features/ai-config/types'
import { STATUS_ENABLE } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { McpTokenCreateDialog, type McpTokenForm } from './components/McpTokenCreateDialog'

const emptyForm: McpTokenForm = {
  name: '',
}

/**
 * 渲染当前用户 MCP Token 管理页。
 */
export function McpTokensPage() {
  const [tokens, setTokens] = useState<AiMcpAccessToken[]>([])
  const [projects, setProjects] = useState<AiProject[]>([])
  const [scenarios, setScenarios] = useState<AiScenario[]>([])
  const [scenarioIdsByProject, setScenarioIdsByProject] = useState<Record<number, number[]>>({})
  const [form, setForm] = useState<McpTokenForm>(emptyForm)
  const [created, setCreated] = useState<CreatedMcpAccessToken | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [error, setError] = useState('')

  const projectMap = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects])
  const scenarioMap = useMemo(() => new Map(scenarios.map((scenario) => [scenario.id, scenario])), [scenarios])

  const loadData = useCallback(async () => {
    setError('')
    try {
      const [tokenList, projectPage, scenarioPage] = await Promise.all([
        listMcpTokens(),
        pageProjects({ pageNo: 1, pageSize: 100 }),
        pageScenarios({ pageNo: 1, pageSize: 100 }),
      ])
      setTokens(tokenList)
      setProjects(projectPage.list)
      setScenarios(scenarioPage.list)
      const relationEntries = await Promise.all(
        projectPage.list.map(async (project) => [
          project.id,
          (await listProjectScenarioRelations(project.id)).map((relation) => relation.scenarioId),
        ] as const),
      )
      setScenarioIdsByProject(Object.fromEntries(relationEntries))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载 MCP Token 失败')
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openCreate = () => {
    setForm(emptyForm)
    setCreated(null)
    setDialogOpen(true)
  }

  const closeDialog = (open: boolean) => {
    setDialogOpen(open)
    if (!open) {
      setCreated(null)
      setForm(emptyForm)
    }
  }

  const disableToken = async (token: AiMcpAccessToken) => {
    await disableMcpToken(token.id)
    await loadData()
  }

  const removeToken = async (token: AiMcpAccessToken) => {
    await deleteMcpToken(token.id)
    await loadData()
  }

  return (
    <ResourcePageShell
      title="MCP Token"
      description="维护当前用户用于本地 MCP 客户端连接 Gateway 的访问令牌。"
      actions={
        <Button onClick={openCreate}>
          <Plus data-icon="inline-start" />
          创建 Token
        </Button>
      }
    >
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
        projects={projects}
        scenarios={scenarios}
        scenarioIdsByProject={scenarioIdsByProject}
        onOpenChange={closeDialog}
        onFormChange={setForm}
        onCreated={setCreated}
        onRefresh={loadData}
      />
    </ResourcePageShell>
  )
}
