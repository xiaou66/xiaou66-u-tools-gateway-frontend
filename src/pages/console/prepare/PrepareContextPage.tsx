/**
 * 任务上下文调试页面。
 *
 * 该页面用于验证 `prepare-context` 后端闭环：输入项目、任务和可选场景后，
 * 展示 Gateway 返回的 Project、Scenario、Skill、Workflow、可用能力和阻断能力。
 */
import { useState } from 'react'
import { Send } from 'lucide-react'
import { prepareTaskContext } from '@/features/ai-config/api/task'
import { KeyValuePanel } from '@/features/ai-config/components/KeyValuePanel'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import type { PreparedTaskContext, PrepareTaskContextRequest } from '@/features/ai-config/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Separator } from '@/shared/components/ui/separator'
import { Textarea } from '@/shared/components/ui/textarea'

const initialForm: PrepareTaskContextRequest = {
  projectKey: '',
  task: '',
  clientType: 'codex',
  explicitScenarioKey: '',
}

/**
 * 渲染任务上下文调试页。
 */
export function PrepareContextPage() {
  const [form, setForm] = useState<PrepareTaskContextRequest>(initialForm)
  const [result, setResult] = useState<PreparedTaskContext | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    const validationError = validateForm(form)
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    setError('')
    try {
      setResult(
        await prepareTaskContext({
          ...form,
          explicitScenarioKey: form.explicitScenarioKey?.trim() || undefined,
        }),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : '准备任务上下文失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ResourcePageShell title="Prepare Context 调试" description="调用运行态接口，验证 Project、Scenario、Skill 和 Capability 的上下文返回。">
      <div className="grid gap-0 lg:grid-cols-[420px_1fr]">
        <PrepareForm form={form} loading={loading} error={error} onFormChange={setForm} onSubmit={submit} />
        <ResultPanel result={result} />
      </div>
    </ResourcePageShell>
  )
}

function PrepareForm({
  form,
  loading,
  error,
  onFormChange,
  onSubmit,
}: {
  form: PrepareTaskContextRequest
  loading: boolean
  error: string
  onFormChange: (form: PrepareTaskContextRequest) => void
  onSubmit: () => Promise<void>
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border p-4 lg:border-r lg:border-b-0">
      <FormInput label="projectKey" value={form.projectKey} onChange={(projectKey) => onFormChange({ ...form, projectKey })} />
      <FormInput label="clientType" value={form.clientType} onChange={(clientType) => onFormChange({ ...form, clientType })} />
      <FormInput
        label="explicitScenarioKey"
        value={form.explicitScenarioKey || ''}
        onChange={(explicitScenarioKey) => onFormChange({ ...form, explicitScenarioKey })}
      />
      <div className="flex flex-col gap-2">
        <Label>task</Label>
        <Textarea
          className="min-h-36"
          value={form.task}
          onChange={(event) => onFormChange({ ...form, task: event.target.value })}
          placeholder="例如：帮我排查订单查询接口慢的问题"
        />
      </div>
      {error && <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      <Button disabled={loading} onClick={() => void onSubmit()}>
        <Send data-icon="inline-start" />
        {loading ? '准备中...' : '准备上下文'}
      </Button>
    </div>
  )
}

function ResultPanel({ result }: { result: PreparedTaskContext | null }) {
  if (!result) {
    return <div className="p-8 text-sm text-muted-foreground">提交左侧表单后，这里会展示 Gateway 返回的任务上下文。</div>
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <KeyValuePanel
        items={[
          { label: 'Project', value: result.project ? `${result.project.key} / ${result.project.displayName || '-'}` : '-' },
          { label: 'Scenario', value: result.scenario ? `${result.scenario.key} / ${result.scenario.name}` : '-' },
        ]}
      />
      <ResultSection title="Skills">
        {result.skills.length === 0 ? (
          <EmptyText text="没有返回 Skill。" />
        ) : (
          result.skills.map((skill) => <ContentBlock key={skill.key} title={`${skill.key} · ${skill.version}`} content={skill.content} />)
        )}
      </ResultSection>
      {result.workflow && (
        <ResultSection title="Workflow">
          <ContentBlock title={result.workflow.key} content={result.workflow.content} />
        </ResultSection>
      )}
      <CapabilityList title="Available Capabilities" items={result.availableCapabilities} />
      <BlockedCapabilityList items={result.blockedCapabilities} />
      <ResultSection title="Instructions">
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-6">{result.instructions}</div>
      </ResultSection>
    </div>
  )
}

function ResultSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <Separator className="flex-1" />
      </div>
      {children}
    </section>
  )
}

function CapabilityList({
  title,
  items,
}: {
  title: string
  items: Array<{ key: string; name: string; type: string; riskLevel: string }>
}) {
  return (
    <ResultSection title={title}>
      {items.length === 0 ? (
        <EmptyText text="没有可用能力。" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <Badge key={item.key} variant="secondary">
              {item.key} / {item.type} / {item.riskLevel}
            </Badge>
          ))}
        </div>
      )}
    </ResultSection>
  )
}

function BlockedCapabilityList({ items }: { items: Array<{ key: string; name: string; riskLevel: string; reason: string }> }) {
  return (
    <ResultSection title="Blocked Capabilities">
      {items.length === 0 ? (
        <EmptyText text="没有被阻断的能力。" />
      ) : (
        <div className="grid gap-2">
          {items.map((item) => (
            <div key={item.key} className="rounded-lg border border-border p-3 text-sm">
              <div className="font-medium">{item.key}</div>
              <div className="mt-1 text-muted-foreground">
                {item.name} / {item.riskLevel} / {item.reason}
              </div>
            </div>
          ))}
        </div>
      )}
    </ResultSection>
  )
}

function ContentBlock({ title, content }: { title: string; content: string }) {
  return (
    <article className="rounded-lg border border-border">
      <header className="border-b border-border px-3 py-2 text-sm font-medium">{title}</header>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap p-3 font-mono text-xs leading-5 text-muted-foreground">{content}</pre>
    </article>
  )
}

function EmptyText({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">{text}</div>
}

function FormInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

function validateForm(form: PrepareTaskContextRequest): string {
  if (!form.projectKey.trim()) {
    return 'projectKey 不能为空'
  }
  if (!form.task.trim()) {
    return 'task 不能为空'
  }
  if (!form.clientType.trim()) {
    return 'clientType 不能为空'
  }
  return ''
}
