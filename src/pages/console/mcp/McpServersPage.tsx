/**
 * 外部 MCP Server 管理页面。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import {
  createMcpServer,
  deleteMcpServer,
  getMcpServerDeleteImpact,
  listMcpTools,
  pageMcpServers,
  syncMcpServerTools,
  updateMcpServer,
  updateMcpServerStatus,
} from '@/features/ai-config/api/mcpServers'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import type { AiMcpServer, AiMcpServerDeleteImpact, AiMcpTool } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
import { riskLevelLabel } from '@/pages/console/capabilities/components/capabilityLabels'
import { Button } from '@/shared/components/ui/button'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Badge } from '@/shared/components/ui/badge'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import type { PageResult } from '@/shared/api/types'
import { McpServerDialog, type McpServerForm } from './components/McpServerDialog'
import { McpServerDeleteDialog } from './components/McpServerDeleteDialog'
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
  clearCredential: false,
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
  const [deleteTarget, setDeleteTarget] = useState<AiMcpServer | null>(null)
  const [deleteImpact, setDeleteImpact] = useState<AiMcpServerDeleteImpact | null>(null)
  const [deleting, setDeleting] = useState(false)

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
      credentialConfigured: server.credentialConfigured,
      clearCredential: false,
      riskLevel: server.riskLevel,
    })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    const { id, credentialConfigured: _credentialConfigured, clearCredential, ...payload } = form
    if (id) {
      await updateMcpServer({ ...payload, id, clearCredential })
    } else {
      await createMcpServer(payload)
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

  const openDelete = async (server: AiMcpServer) => {
    setError('')
    setDeleteTarget(server)
    setDeleteImpact(null)
    try {
      setDeleteImpact(await getMcpServerDeleteImpact(server.id))
    } catch (err) {
      setDeleteTarget(null)
      setError(err instanceof Error ? err.message : '加载删除影响失败')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    setDeleting(true)
    try {
      await deleteMcpServer(deleteTarget.id)
      setDeleteTarget(null)
      setDeleteImpact(null)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除 MCP Server 失败')
    } finally {
      setDeleting(false)
    }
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
      {error && (
        <div className="px-4 pt-4">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}
      <div className="flex flex-col gap-3 p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名称</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>Transport</TableHead>
              <TableHead>风险</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>凭证</TableHead>
              <TableHead>最近同步</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.list.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-sm text-muted-foreground">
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
                    <Badge variant="outline">{server.credentialConfigured ? '已配置' : '未配置'}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-sm">
                      <span>{server.lastSyncStatus || '-'}</span>
                      <span className="text-xs text-muted-foreground">{server.lastSyncTime || '-'}</span>
                      {server.lastSyncError && (
                        <span className="max-w-56 truncate text-xs text-destructive" title={server.lastSyncError}>
                          {server.lastSyncError}
                        </span>
                      )}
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
                      <Button variant="ghost" size="sm" onClick={() => void openDelete(server)}>
                        <Trash2 data-icon="inline-start" />
                        删除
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
      <McpServerDeleteDialog
        server={deleteTarget}
        impact={deleteImpact}
        deleting={deleting}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null)
            setDeleteImpact(null)
          }
        }}
        onConfirm={confirmDelete}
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
