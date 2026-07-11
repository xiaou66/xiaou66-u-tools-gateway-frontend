/**
 * 外部 MCP Server 管理页面。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import {
  createMcpServer,
  listMcpTools,
  pageMcpServers,
  syncMcpServerTools,
  updateMcpServer,
  updateMcpServerStatus,
} from '@/features/ai-config/api/mcpServers'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiMcpServer, AiMcpTool } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { riskLevelLabel } from '@/pages/console/capabilities/components/capabilityLabels'
import { Button } from '@/shared/components/ui/button'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import type { PageResult } from '@/shared/api/types'
import { McpServerDialog, type McpServerForm } from './components/McpServerDialog'
import { McpToolTable } from './components/McpToolTable'

const PAGE_SIZE = 10

const emptyForm: McpServerForm = {
  key: '',
  name: '',
  transport: 'STREAMABLE_HTTP',
  endpoint: '',
  configJson: '',
  encryptedCredentialJson: '',
  riskLevel: 'low',
}

/**
 * 渲染外部 MCP Server 管理页。
 */
export function McpServersPage() {
  const [data, setData] = useState<PageResult<AiMcpServer>>({ list: [], total: 0 })
  const [error, setError] = useState('')
  const [form, setForm] = useState<McpServerForm>(emptyForm)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toolTarget, setToolTarget] = useState<AiMcpServer | null>(null)
  const [tools, setTools] = useState<AiMcpTool[]>([])

  const loadData = useCallback(async () => {
    setError('')
    try {
      setData(await pageMcpServers({ pageNo: 1, pageSize: PAGE_SIZE }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载 MCP Server 失败')
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (server: AiMcpServer) => {
    setForm({
      id: server.id,
      key: server.key,
      name: server.name,
      transport: server.transport,
      endpoint: server.endpoint || '',
      configJson: server.configJson || '',
      encryptedCredentialJson: '',
      riskLevel: server.riskLevel,
    })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (form.id) {
      await updateMcpServer({ ...form, id: form.id })
    } else {
      await createMcpServer(form)
    }
    setDialogOpen(false)
    await loadData()
  }

  const toggleStatus = async (server: AiMcpServer) => {
    await updateMcpServerStatus({
      id: server.id,
      status: server.status === STATUS_ENABLE ? STATUS_DISABLE : STATUS_ENABLE,
    })
    await loadData()
  }

  const syncTools = async (server: AiMcpServer) => {
    await syncMcpServerTools(server.id)
    await loadData()
  }

  const openTools = async (server: AiMcpServer) => {
    setToolTarget(server)
    setTools(await listMcpTools(server.id))
  }

  return (
    <ResourcePageShell
      title="MCP Server"
      description="维护 Gateway 聚合代理可访问的外部 MCP Server 和工具快照。"
      actions={
        <Button onClick={openCreate}>
          <Plus data-icon="inline-start" />
          创建 Server
        </Button>
      }
    >
      {error && <div className="border-b border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <div className="flex flex-col gap-3 p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名称</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>Transport</TableHead>
              <TableHead>风险</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>最近同步</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.list.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                  暂无外部 MCP Server。
                </TableCell>
              </TableRow>
            ) : (
              data.list.map((server) => (
                <TableRow key={server.id}>
                  <TableCell className="font-medium">{server.name}</TableCell>
                  <TableCell>{server.key}</TableCell>
                  <TableCell>{server.transport}</TableCell>
                  <TableCell>{riskLevelLabel(server.riskLevel)}</TableCell>
                  <TableCell>
                    <StatusBadge status={server.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-sm">
                      <span>{server.lastSyncStatus || '-'}</span>
                      <span className="text-xs text-muted-foreground">{server.lastSyncTime || '-'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(server)}>
                        编辑
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => void openTools(server)}>
                        工具
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => void syncTools(server)}>
                        <RefreshCw data-icon="inline-start" />
                        同步
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void toggleStatus(server)}>
                        {server.status === STATUS_ENABLE ? '禁用' : '启用'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground">共 {data.total} 条</p>
      </div>
      <McpServerDialog
        open={dialogOpen}
        form={form}
        onOpenChange={setDialogOpen}
        onFormChange={setForm}
        onSubmit={submitForm}
      />
      <Drawer
        open={Boolean(toolTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setToolTarget(null)
            setTools([])
          }
        }}
      >
        <DrawerContent className="max-w-5xl">
          <DrawerHeader>
            <DrawerTitle>{toolTarget ? `${toolTarget.name} 工具快照` : '工具快照'}</DrawerTitle>
          </DrawerHeader>
          <div className="mx-6 mb-6 rounded-lg border p-4">
            <McpToolTable tools={tools} />
          </div>
        </DrawerContent>
      </Drawer>
    </ResourcePageShell>
  )
}
