/**
 * 外部 MCP Server 管理页面。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import { PERMISSIONS } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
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
  const { hasPermission } = useAuth()
  const [data, setData] = useState<PageResult<AiMcpServer>>({ list: [], total: 0 })
  const [error, setError] = useState('')
  const [form, setForm] = useState<McpServerForm>(emptyForm)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toolTarget, setToolTarget] = useState<AiMcpServer | null>(null)
  const [tools, setTools] = useState<AiMcpTool[]>([])
  const [deleteTarget, setDeleteTarget] = useState<AiMcpServer | null>(null)
  const [deleteImpact, setDeleteImpact] = useState<AiMcpServerDeleteImpact | null>(null)
  const [deleting, setDeleting] = useState(false)
  const canCreate = hasPermission(PERMISSIONS.AI_MCP_SERVER_CREATE)
  const canUpdate = hasPermission(PERMISSIONS.AI_MCP_SERVER_UPDATE)
  const canUpdateStatus = hasPermission(PERMISSIONS.AI_MCP_SERVER_UPDATE_STATUS)
  const canSync = hasPermission(PERMISSIONS.AI_MCP_SERVER_SYNC)
  const canDelete = hasPermission(PERMISSIONS.AI_MCP_SERVER_DELETE)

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
      actions={canCreate ? (
        <Button onClick={openCreate}>
          <Plus data-icon="inline-start" />
          创建 Server
        </Button>
      ) : undefined}
    >
      {error && (
        <div className="px-4 pt-4">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}
      <McpServerTable
        data={data}
        actions={{ update: canUpdate, updateStatus: canUpdateStatus, sync: canSync, delete: canDelete }}
        onEdit={openEdit}
        onOpenTools={openTools}
        onSync={syncTools}
        onToggleStatus={toggleStatus}
        onDelete={openDelete}
      />
      <McpServerOverlays
        dialog={{ open: dialogOpen, form, setOpen: setDialogOpen, setForm, submit: submitForm }}
        deletion={{ server: deleteTarget, impact: deleteImpact, deleting, setServer: setDeleteTarget, setImpact: setDeleteImpact, confirm: confirmDelete }}
        tools={{ server: toolTarget, items: tools, setServer: setToolTarget, setItems: setTools }}
      />
    </ResourcePageShell>
  )
}

/** MCP Server 弹层所需状态与命令。 */
type McpServerOverlaysProps = {
  /** 创建或编辑弹窗状态。 */
  dialog: {
    /** 是否打开。 */
    open: boolean
    /** 当前表单。 */
    form: McpServerForm
    /** 更新打开状态。 */
    setOpen: (open: boolean) => void
    /** 更新表单。 */
    setForm: (form: McpServerForm) => void
    /** 提交表单。 */
    submit: () => Promise<void>
  }
  /** 物理删除弹窗状态。 */
  deletion: {
    /** 当前删除目标。 */
    server: AiMcpServer | null
    /** 删除影响范围。 */
    impact: AiMcpServerDeleteImpact | null
    /** 是否正在删除。 */
    deleting: boolean
    /** 更新删除目标。 */
    setServer: (server: AiMcpServer | null) => void
    /** 更新影响范围。 */
    setImpact: (impact: AiMcpServerDeleteImpact | null) => void
    /** 确认删除。 */
    confirm: () => Promise<void>
  }
  /** 工具快照抽屉状态。 */
  tools: {
    /** 当前 Server。 */
    server: AiMcpServer | null
    /** 工具快照列表。 */
    items: AiMcpTool[]
    /** 更新当前 Server。 */
    setServer: (server: AiMcpServer | null) => void
    /** 更新工具列表。 */
    setItems: (items: AiMcpTool[]) => void
  }
}

/** 渲染表单、删除确认和工具快照弹层。 */
function McpServerOverlays({ dialog, deletion, tools }: McpServerOverlaysProps) {
  return <>
    <McpServerDialog open={dialog.open} form={dialog.form} onOpenChange={dialog.setOpen} onFormChange={dialog.setForm} onSubmit={dialog.submit} />
    <McpServerDeleteDialog
      server={deletion.server}
      impact={deletion.impact}
      deleting={deletion.deleting}
      onOpenChange={(open) => {
        if (open || deletion.deleting) return
        deletion.setServer(null)
        deletion.setImpact(null)
      }}
      onConfirm={deletion.confirm}
    />
    <Drawer open={Boolean(tools.server)} onOpenChange={(open) => {
      if (open) return
      tools.setServer(null)
      tools.setItems([])
    }}>
      <DrawerContent className="max-w-5xl">
        <DrawerHeader><DrawerTitle>{tools.server ? `${tools.server.name} 工具快照` : '工具快照'}</DrawerTitle></DrawerHeader>
        <div className="mx-6 mb-6 rounded-lg border p-4"><McpToolTable tools={tools.items} /></div>
      </DrawerContent>
    </Drawer>
  </>
}

/** MCP Server 表格属性。 */
type McpServerTableProps = {
  /** 当前服务端分页。 */
  data: PageResult<AiMcpServer>
  /** 当前身份可见的写动作。 */
  actions: {
    /** 是否可编辑。 */
    update: boolean
    /** 是否可启停。 */
    updateStatus: boolean
    /** 是否可同步工具。 */
    sync: boolean
    /** 是否可物理删除。 */
    delete: boolean
  }
  /** 打开编辑弹窗。 */
  onEdit: (server: AiMcpServer) => void
  /** 打开工具快照。 */
  onOpenTools: (server: AiMcpServer) => Promise<void>
  /** 同步工具快照。 */
  onSync: (server: AiMcpServer) => Promise<void>
  /** 切换启用状态。 */
  onToggleStatus: (server: AiMcpServer) => Promise<void>
  /** 打开物理删除确认。 */
  onDelete: (server: AiMcpServer) => Promise<void>
}

/** 渲染 MCP Server 列表，查看工具作为基础读操作始终保留。 */
function McpServerTable({ data, actions, onEdit, onOpenTools, onSync, onToggleStatus, onDelete }: McpServerTableProps) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader><TableRow>
          <TableHead>名称</TableHead><TableHead>Key</TableHead><TableHead>Transport</TableHead><TableHead>风险</TableHead>
          <TableHead>状态</TableHead><TableHead>凭证</TableHead><TableHead>最近同步</TableHead><TableHead className="text-right">操作</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {data.list.length === 0 ? <TableRow><TableCell colSpan={8} className="h-32 text-center text-sm text-muted-foreground">暂无外部 MCP Server。</TableCell></TableRow> : data.list.map((server) => (
            <TableRow key={server.id}>
              <TableCell className="font-medium">{server.name}</TableCell>
              <TableCell>{server.key}</TableCell>
              <TableCell>{server.transport}</TableCell>
              <TableCell>{riskLevelLabel(server.riskLevel)}</TableCell>
              <TableCell><StatusBadge status={server.status} /></TableCell>
              <TableCell><Badge variant="outline">{server.credentialConfigured ? '已配置' : '未配置'}</Badge></TableCell>
              <TableCell><McpServerSyncSummary server={server} /></TableCell>
              <TableCell><div className="flex justify-end gap-2">
                {actions.update && <Button variant="outline" size="sm" onClick={() => onEdit(server)}>编辑</Button>}
                <Button variant="outline" size="sm" onClick={() => void onOpenTools(server)}>工具</Button>
                {actions.sync && <Button variant="outline" size="sm" onClick={() => void onSync(server)}><RefreshCw data-icon="inline-start" />同步</Button>}
                {actions.updateStatus && <Button variant="ghost" size="sm" onClick={() => void onToggleStatus(server)}>{server.status === STATUS_ENABLE ? '禁用' : '启用'}</Button>}
                {actions.delete && <Button variant="ghost" size="sm" onClick={() => void onDelete(server)}><Trash2 data-icon="inline-start" />删除</Button>}
              </div></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">共 {data.total} 条</p>
    </div>
  )
}

/** 渲染最近同步结果，错误摘要限制宽度以维持表格布局。 */
function McpServerSyncSummary({ server }: { server: AiMcpServer }) {
  return <div className="flex flex-col text-sm">
    <span>{server.lastSyncStatus || '-'}</span>
    <span className="text-xs text-muted-foreground">{server.lastSyncTime || '-'}</span>
    {server.lastSyncError && <span className="max-w-56 truncate text-xs text-destructive" title={server.lastSyncError}>{server.lastSyncError}</span>}
  </div>
}
