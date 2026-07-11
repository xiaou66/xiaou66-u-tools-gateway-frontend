/**
 * MCP Token 创建弹窗。
 */
import { useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { createMcpToken } from '@/features/ai-config/api/mcpTokens'
import type { AiProject, AiScenario, CreatedMcpAccessToken } from '@/features/ai-config/types'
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

const NO_SCENARIO = 'default'

export type McpTokenForm = {
  name: string
  projectId?: number
  scenarioId?: number
  expiresAt?: string
}

export type McpTokenCreateDialogProps = {
  open: boolean
  form: McpTokenForm
  created: CreatedMcpAccessToken | null
  projects: AiProject[]
  scenarios: AiScenario[]
  scenarioIdsByProject: Record<number, number[]>
  onOpenChange: (open: boolean) => void
  onFormChange: (form: McpTokenForm) => void
  onCreated: (created: CreatedMcpAccessToken) => void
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
  scenarios,
  scenarioIdsByProject,
  onOpenChange,
  onFormChange,
  onCreated,
  onRefresh,
}: McpTokenCreateDialogProps) {
  const [client, setClient] = useState<'claude' | 'codex'>('claude')
  const [transport, setTransport] = useState<'STREAMABLE_HTTP' | 'SSE'>('STREAMABLE_HTTP')
  const availableScenarios = useMemo(() => {
    const ids = new Set(form.projectId ? scenarioIdsByProject[form.projectId] || [] : [])
    return scenarios.filter((scenario) => ids.has(scenario.id))
  }, [form.projectId, scenarioIdsByProject, scenarios])
  const clientConfig = useMemo(() => {
    if (!created) {
      return ''
    }
    const endpoint = `${window.location.origin}/${transport === 'SSE' ? 'sse' : 'mcp'}`
    if (client === 'codex') {
      return [
        '[mcp_servers.u-ai-gateway]',
        `url = "${endpoint}"`,
        `http_headers = { Authorization = "Bearer ${created.plainToken}" }`,
      ].join('\n')
    }
    return JSON.stringify(
      {
        mcpServers: {
          'u-ai-gateway': {
            type: transport === 'SSE' ? 'sse' : 'http',
            url: endpoint,
            headers: { Authorization: `Bearer ${created.plainToken}` },
          },
        },
      },
      null,
      2,
    )
  }, [client, created, transport])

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
                  <Select value={client} onValueChange={(value) => setClient(value as 'claude' | 'codex')}>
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
                      <SelectItem value="STREAMABLE_HTTP">Streamable HTTP</SelectItem>
                      <SelectItem value="SSE">SSE</SelectItem>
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
