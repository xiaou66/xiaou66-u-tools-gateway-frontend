/**
 * MCP Server 物理删除确认弹窗。
 */
import type { AiMcpServer, AiMcpServerDeleteImpact } from '@/features/ai-config/types'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

export type McpServerDeleteDialogProps = {
  server: AiMcpServer | null
  impact: AiMcpServerDeleteImpact | null
  deleting: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<void>
}

/**
 * 展示不可逆清理范围并执行二次确认。
 */
export function McpServerDeleteDialog({
  server,
  impact,
  deleting,
  onOpenChange,
  onConfirm,
}: McpServerDeleteDialogProps) {
  return (
    <Dialog open={Boolean(server)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>物理删除 {server?.name || 'MCP Server'}</DialogTitle>
          <DialogDescription>该操作不可撤销，历史审计记录会保留。</DialogDescription>
        </DialogHeader>
        <Alert variant="destructive">
          <AlertTitle>将级联清理运行配置</AlertTitle>
          <AlertDescription>
            {impact
              ? `${impact.toolCount} 个工具快照、${impact.serverRelationCount + impact.toolRelationCount} 条资源关系，影响 ${impact.affectedCapabilityCount} 个能力。`
              : '正在计算删除影响范围…'}
          </AlertDescription>
        </Alert>
        <DialogFooter showCloseButton>
          <Button variant="destructive" disabled={!impact || deleting} onClick={() => void onConfirm()}>
            {deleting ? '删除中…' : '确认物理删除'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
