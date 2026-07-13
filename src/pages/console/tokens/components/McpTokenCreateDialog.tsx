/**
 * MCP Token 创建弹窗。
 *
 * 该组件只消费自有 Token 创建选项的安全投影，并从所选项目的内嵌场景中
 * 构造场景列表，避免依赖后台配置读取权限。
 */
import { useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { createMcpToken } from '@/features/ai-config/api/mcpTokens'
import type { CreatedMcpAccessToken, McpTokenCreateProjectOption } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'
import {
  availableTransports,
  buildMcpClientConfig,
  type McpClient,
  type McpTransport,
} from './clientConfig'

const NO_SCENARIO = 'default'

export type McpTokenForm = {
  /** Token 展示名称。 */
  name: string
  /** 绑定项目主键。 */
  projectId?: number
  /** 可选绑定场景主键。 */
  scenarioId?: number
  /** 可选过期时间。 */
  expiresAt?: string
}

/** MCP Token 创建弹窗参数。 */
export type McpTokenCreateDialogProps = {
  /** 弹窗是否打开。 */
  open: boolean
  /** 当前创建表单。 */
  form: McpTokenForm
  /** 创建成功后只展示一次的 Token。 */
  created: CreatedMcpAccessToken | null
  /** 当前用户可用于创建 Token 的安全项目选项。 */
  projects: McpTokenCreateProjectOption[]
  /** 弹窗开关回调。 */
  onOpenChange: (open: boolean) => void
  /** 表单变更回调。 */
  onFormChange: (form: McpTokenForm) => void
  /** 创建成功回调。 */
  onCreated: (created: CreatedMcpAccessToken) => void
  /** 创建后刷新 Token 列表。 */
  onRefresh: () => Promise<void>
}

/**
 * 渲染 MCP Token 创建表单。
 */
export function McpTokenCreateDialog({
  open,
  form,
  created,
  projects,
  onOpenChange,
  onFormChange,
  onCreated,
  onRefresh,
}: McpTokenCreateDialogProps) {
  const [client, setClient] = useState<McpClient>('claude')
  const [transport, setTransport] = useState<McpTransport>('STREAMABLE_HTTP')
  const transports = availableTransports(client)
  const availableScenarios = useMemo(
    () => projects.find((project) => project.id === form.projectId)?.scenarios ?? [],
    [form.projectId, projects],
  )
  const clientConfig = useMemo(() => {
    if (!created) {
      return ''
    }
    return buildMcpClientConfig({
      client,
      transport,
      origin: window.location.origin,
      token: created.plainToken,
    })
  }, [client, created, transport])

  /** 切换到 Codex 时同步移除不受支持的 SSE 选择。 */
  const changeClient = (value: string) => {
    const nextClient = value as McpClient
    setClient(nextClient)
    if (nextClient === 'codex') {
      setTransport('STREAMABLE_HTTP')
    }
  }

  /** 提交当前安全选项中的项目和场景，并切换到一次性明文展示。 */
  const submit = async () => {
    if (!form.projectId) {
      return
    }
    const response = await createMcpToken({
      name: form.name,
      projectId: form.projectId,
      scenarioId: form.scenarioId,
      expiresAt: form.expiresAt || undefined,
    })
    onCreated(response)
    await onRefresh()
  }

  /** 复制仅在当前弹窗生命周期存在的客户端配置。 */
  const copyConfig = async () => {
    await navigator.clipboard.writeText(clientConfig)
    toast.success('客户端配置已复制')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>创建 MCP Token</DialogTitle>
          <DialogDescription>明文 token 只在创建成功后展示一次。</DialogDescription>
        </DialogHeader>
        {created ? (
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>Plain Token</Label>
              <Input value={created.plainToken} readOnly className="font-mono text-xs" />
            </div>
            <div className="grid gap-2">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label>客户端</Label>
                  <Select value={client} onValueChange={changeClient}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="claude">Claude Code</SelectItem>
                      <SelectItem value="codex">Codex</SelectItem>
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Transport</Label>
                  <Select value={transport} onValueChange={(value) => setTransport(value as typeof transport)}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      {transports.map((value) => (
                        <SelectItem key={value} value={value}>
                          {value === 'SSE' ? 'SSE' : 'Streamable HTTP'}
                        </SelectItem>
                      ))}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label>客户端配置</Label>
                <Button variant="outline" size="sm" onClick={() => void copyConfig()}>
                  <Copy data-icon="inline-start" />
                  复制
                </Button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border bg-muted p-3 text-xs">{clientConfig}</pre>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="mcp-token-name">名称</Label>
              <Input
                id="mcp-token-name"
                value={form.name}
                onChange={(event) => onFormChange({ ...form, name: event.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label>绑定项目</Label>
              <Select
                value={form.projectId ? String(form.projectId) : ''}
                onValueChange={(value) => onFormChange({ ...form, projectId: Number(value), scenarioId: undefined })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择项目" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={String(project.id)}>
                        {project.displayName || project.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>绑定场景</Label>
              <Select
                value={form.scenarioId ? String(form.scenarioId) : NO_SCENARIO}
                onValueChange={(value) =>
                  onFormChange({ ...form, scenarioId: value === NO_SCENARIO ? undefined : Number(value) })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={NO_SCENARIO}>使用项目默认场景</SelectItem>
                    {availableScenarios.map((scenario) => (
                      <SelectItem key={scenario.id} value={String(scenario.id)}>
                        {scenario.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mcp-token-expires-at">过期时间</Label>
              <Input
                id="mcp-token-expires-at"
                type="datetime-local"
                value={form.expiresAt || ''}
                onChange={(event) => onFormChange({ ...form, expiresAt: event.target.value || undefined })}
              />
              <p className="text-xs text-muted-foreground">留空表示永不过期。</p>
            </div>
          </div>
        )}
        <DialogFooter showCloseButton>
          {!created && <Button onClick={() => void submit()}>创建</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
