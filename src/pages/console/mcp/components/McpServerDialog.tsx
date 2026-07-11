/**
 * 外部 MCP Server 创建/编辑弹窗。
 */
import { MCP_TRANSPORTS, RISK_LEVELS, type AiMcpServerCreateRequest, type McpTransport, type RiskLevel } from '@/features/ai-config/types'
import { RISK_LEVEL_LABELS } from '@/pages/console/capabilities/components/capabilityLabels'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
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
import { Textarea } from '@/shared/components/ui/textarea'

/**
 * MCP Server 表单。
 */
export type McpServerForm = AiMcpServerCreateRequest & {
  id?: number
  credentialConfigured?: boolean
  clearCredential?: boolean
}

export type McpServerDialogProps = {
  open: boolean
  form: McpServerForm
  onOpenChange: (open: boolean) => void
  onFormChange: (form: McpServerForm) => void
  onSubmit: () => Promise<void>
}

/**
 * 渲染 MCP Server 表单弹窗。
 */
export function McpServerDialog({ open, form, onOpenChange, onFormChange, onSubmit }: McpServerDialogProps) {
  const setField = <K extends keyof McpServerForm>(key: K, value: McpServerForm[K]) => {
    onFormChange({ ...form, [key]: value })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑 MCP Server' : '创建 MCP Server'}</DialogTitle>
          <DialogDescription>维护 Gateway 可代理的外部 MCP Server 配置。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="mcp-server-key">Server Key</Label>
            <Input
              id="mcp-server-key"
              value={form.key}
              disabled={Boolean(form.id)}
              onChange={(event) => setField('key', event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="mcp-server-name">名称</Label>
            <Input id="mcp-server-name" value={form.name} onChange={(event) => setField('name', event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Transport</Label>
            <Select value={form.transport} onValueChange={(value) => setField('transport', value as McpTransport)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {MCP_TRANSPORTS.map((transport) => (
                    <SelectItem key={transport} value={transport}>
                      {transport}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>风险等级</Label>
            <Select value={form.riskLevel} onValueChange={(value) => setField('riskLevel', value as RiskLevel)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {RISK_LEVELS.map((riskLevel) => (
                    <SelectItem key={riskLevel} value={riskLevel}>
                      {RISK_LEVEL_LABELS[riskLevel]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2 md:col-span-2">
            <Label htmlFor="mcp-server-endpoint">Endpoint</Label>
            <Input
              id="mcp-server-endpoint"
              value={form.endpoint || ''}
              onChange={(event) => setField('endpoint', event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="mcp-server-config">连接配置 JSON</Label>
            <Textarea
              id="mcp-server-config"
              value={form.configJson || ''}
              className="min-h-28 font-mono text-xs"
              onChange={(event) => setField('configJson', event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="mcp-server-credential">凭证 Header JSON</Label>
            <Textarea
              id="mcp-server-credential"
              value={form.encryptedCredentialJson || ''}
              className="min-h-28 font-mono text-xs"
              disabled={Boolean(form.clearCredential)}
              placeholder={'{"headers":{"Authorization":"Bearer ..."}}'}
              onChange={(event) => setField('encryptedCredentialJson', event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {form.id && form.credentialConfigured
                ? '已保存凭证。留空表示保留原值。'
                : '仅接受 headers 对象，保存后不会回显原值。'}
            </p>
            {form.id && form.credentialConfigured && (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={Boolean(form.clearCredential)}
                  onCheckedChange={(checked) => setField('clearCredential', checked === true)}
                />
                清除已保存凭证
              </label>
            )}
          </div>
        </div>
        <DialogFooter showCloseButton>
          <Button onClick={() => void onSubmit()}>{form.id ? '保存' : '创建'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
