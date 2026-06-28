/**
 * Project 绑定场景弹窗。
 *
 * 绑定关系是 Project 页面专属动作，只控制项目可用场景范围，不修改场景本体。
 */
import { ResourceFormInput } from '@/features/ai-config/components/ResourceFormInput'
import type { AiProject } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'

/**
 * Project 绑定场景弹窗属性。
 */
export type ProjectBindDialogProps = {
  /**
   * 当前绑定目标项目。为空时弹窗关闭。
   */
  project: AiProject | null
  /**
   * 待绑定或解绑的场景 ID。
   */
  scenarioId: string
  /**
   * 场景 ID 变化回调。
   */
  onScenarioIdChange: (value: string) => void
  /**
   * 弹窗开关回调。
   */
  onOpenChange: (open: boolean) => void
  /**
   * 绑定动作回调。
   */
  onBind: () => Promise<void>
  /**
   * 解绑动作回调。
   */
  onUnbind: () => Promise<void>
}

/**
 * 渲染项目绑定场景弹窗。
 */
export function ProjectBindDialog({ project, scenarioId, onScenarioIdChange, onOpenChange, onBind, onUnbind }: ProjectBindDialogProps) {
  return (
    <Dialog open={Boolean(project)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>绑定场景</DialogTitle>
          <DialogDescription>绑定关系只控制项目可用场景范围，不覆盖场景内部配置。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <ResourceFormInput label="项目 ID" value={project ? String(project.id) : ''} onChange={() => undefined} readOnly />
          <ResourceFormInput label="场景 ID" type="number" value={scenarioId} onChange={onScenarioIdChange} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => void onUnbind()}>
            解绑
          </Button>
          <Button onClick={() => void onBind()}>绑定</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
