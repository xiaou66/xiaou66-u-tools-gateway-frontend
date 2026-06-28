/**
 * Scenario 绑定能力弹窗。
 *
 * 绑定关系按优先级返回能力，过滤规则仍由后端控制，因此该弹窗只负责收集绑定参数。
 */
import { ResourceFormInput } from '@/features/ai-config/components/ResourceFormInput'
import type { AiScenario } from '@/features/ai-config/types'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'

/**
 * Scenario 绑定能力弹窗属性。
 */
export type ScenarioBindDialogProps = {
  /**
   * 当前绑定目标场景。为空时弹窗关闭。
   */
  scenario: AiScenario | null
  /**
   * 待绑定或解绑的能力 ID。
   */
  capabilityId: string
  /**
   * 绑定优先级。
   */
  priority: string
  /**
   * 能力 ID 变化回调。
   */
  onCapabilityIdChange: (value: string) => void
  /**
   * 优先级变化回调。
   */
  onPriorityChange: (value: string) => void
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
 * 渲染场景绑定能力弹窗。
 */
export function ScenarioBindDialog({
  scenario,
  capabilityId,
  priority,
  onCapabilityIdChange,
  onPriorityChange,
  onOpenChange,
  onBind,
  onUnbind,
}: ScenarioBindDialogProps) {
  return (
    <Dialog open={Boolean(scenario)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>绑定能力</DialogTitle>
          <DialogDescription>绑定关系按优先级返回能力，禁用和高风险能力仍由后端过滤。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <ResourceFormInput label="场景 ID" value={scenario ? String(scenario.id) : ''} onChange={() => undefined} readOnly />
          <ResourceFormInput label="能力 ID" type="number" value={capabilityId} onChange={onCapabilityIdChange} />
          <ResourceFormInput label="优先级" type="number" value={priority} onChange={onPriorityChange} />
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
