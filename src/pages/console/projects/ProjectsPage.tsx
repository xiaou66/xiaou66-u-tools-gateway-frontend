/**
 * Project 配置页面。
 *
 * 该页面面向后台管理员维护项目元数据和默认场景。Project 不代表源码仓库，
 * 只作为 Gateway 判断任务上下文的项目入口。
 */
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { createProject, pageProjects, updateProject, updateProjectStatus } from '@/features/ai-config/api/projects'
import { bindProjectScenario, unbindProjectScenario } from '@/features/ai-config/api/relations'
import { ResourcePageShell } from '@/features/ai-config/components/ResourcePageShell'
import { StatusBadge } from '@/features/ai-config/components/StatusBadge'
import { TagInput } from '@/features/ai-config/components/TagInput'
import type { AiProject, AiProjectCreateRequest, CommonStatus } from '@/features/ai-config/types'
import { STATUS_DISABLE, STATUS_ENABLE } from '@/features/ai-config/types'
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
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table'
import { Textarea } from '@/shared/components/ui/textarea'
import type { PageResult } from '@/shared/api/types'

const PAGE_SIZE = 10
const ALL_STATUS = 'all'

type ProjectForm = AiProjectCreateRequest & {
  id?: number
}

const emptyForm: ProjectForm = {
  key: '',
  name: '',
  displayName: '',
  description: '',
  defaultScenarioKey: '',
  tagNames: [],
  techStackNames: [],
}

/**
 * 渲染 Project 配置页。
 */
export function ProjectsPage() {
  const [pageNo] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<CommonStatus | undefined>()
  const [data, setData] = useState<PageResult<AiProject>>({ list: [], total: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<ProjectForm>(emptyForm)
  const [bindTarget, setBindTarget] = useState<AiProject | null>(null)
  const [bindScenarioId, setBindScenarioId] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await pageProjects({ pageNo, pageSize: PAGE_SIZE, keyword: keyword || undefined, status }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载项目失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, pageNo, status])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openCreateDialog = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEditDialog = (project: AiProject) => {
    setForm({
      id: project.id,
      key: project.key,
      name: project.name,
      displayName: project.displayName || '',
      description: project.description || '',
      defaultScenarioKey: project.defaultScenarioKey || '',
      tagNames: project.tagNames || [],
      techStackNames: project.techStackNames || [],
    })
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (form.id) {
      await updateProject({ ...form, id: form.id })
    } else {
      await createProject(form)
    }
    setDialogOpen(false)
    await loadData()
  }

  const toggleStatus = async (project: AiProject) => {
    await updateProjectStatus({
      id: project.id,
      status: project.status === STATUS_ENABLE ? STATUS_DISABLE : STATUS_ENABLE,
    })
    await loadData()
  }

  const submitBind = async () => {
    if (!bindTarget || !bindScenarioId) {
      return
    }
    await bindProjectScenario({ projectId: bindTarget.id, scenarioId: Number(bindScenarioId) })
    setBindTarget(null)
    setBindScenarioId('')
  }

  const submitUnbind = async () => {
    if (!bindTarget || !bindScenarioId) {
      return
    }
    await unbindProjectScenario({ projectId: bindTarget.id, scenarioId: Number(bindScenarioId) })
    setBindTarget(null)
    setBindScenarioId('')
  }

  return (
    <ResourcePageShell
      title="项目配置"
      description="维护项目元数据、默认场景、普通标签和技术栈标签。"
      actions={
        <Button onClick={openCreateDialog}>
          <Plus data-icon="inline-start" />
          创建项目
        </Button>
      }
    >
      <ProjectToolbar
        keyword={keyword}
        status={status}
        onKeywordChange={setKeyword}
        onStatusChange={setStatus}
        onSearch={loadData}
      />
      {error && <div className="border-t border-border px-4 py-3 text-sm text-destructive">{error}</div>}
      <ProjectTable data={data} loading={loading} onEdit={openEditDialog} onBind={setBindTarget} onToggleStatus={toggleStatus} />
      <ProjectDialog open={dialogOpen} form={form} onOpenChange={setDialogOpen} onFormChange={setForm} onSubmit={submitForm} />
      <ProjectBindDialog
        project={bindTarget}
        scenarioId={bindScenarioId}
        onScenarioIdChange={setBindScenarioId}
        onOpenChange={(open) => {
          if (!open) {
            setBindTarget(null)
          }
        }}
        onBind={submitBind}
        onUnbind={submitUnbind}
      />
    </ResourcePageShell>
  )
}

function ProjectToolbar({
  keyword,
  status,
  onKeywordChange,
  onStatusChange,
  onSearch,
}: {
  keyword: string
  status?: CommonStatus
  onKeywordChange: (value: string) => void
  onStatusChange: (value?: CommonStatus) => void
  onSearch: () => void
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="按标识、名称或展示名称搜索" />
      <Select value={status === undefined ? ALL_STATUS : String(status)} onValueChange={(value) => onStatusChange(parseStatus(value))}>
        <SelectTrigger className="w-full md:w-36">
          <SelectValue placeholder="状态" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL_STATUS}>全部状态</SelectItem>
            <SelectItem value={String(STATUS_ENABLE)}>启用</SelectItem>
            <SelectItem value={String(STATUS_DISABLE)}>禁用</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Button variant="outline" onClick={onSearch}>
        查询
      </Button>
    </div>
  )
}

function ProjectTable({
  data,
  loading,
  onEdit,
  onBind,
  onToggleStatus,
}: {
  data: PageResult<AiProject>
  loading: boolean
  onEdit: (project: AiProject) => void
  onBind: (project: AiProject) => void
  onToggleStatus: (project: AiProject) => void
}) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>项目标识</TableHead>
            <TableHead>项目名称</TableHead>
            <TableHead>展示名称</TableHead>
            <TableHead>默认场景标识</TableHead>
            <TableHead>状态</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={6}>
                <Skeleton className="h-28" />
              </TableCell>
            </TableRow>
          ) : data.list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-32 text-center text-sm text-muted-foreground">
                暂无项目，请先创建项目配置。
              </TableCell>
            </TableRow>
          ) : (
            data.list.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="font-medium">{project.key}</TableCell>
                <TableCell>{project.name}</TableCell>
                <TableCell>{project.displayName || '-'}</TableCell>
                <TableCell>{project.defaultScenarioKey || '-'}</TableCell>
                <TableCell>
                  <StatusBadge status={project.status} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(project)}>
                      编辑
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onBind(project)}>
                      绑定场景
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onToggleStatus(project)}>
                      {project.status === STATUS_ENABLE ? '禁用' : '启用'}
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
  )
}

function ProjectBindDialog({
  project,
  scenarioId,
  onScenarioIdChange,
  onOpenChange,
  onBind,
  onUnbind,
}: {
  project: AiProject | null
  scenarioId: string
  onScenarioIdChange: (value: string) => void
  onOpenChange: (open: boolean) => void
  onBind: () => Promise<void>
  onUnbind: () => Promise<void>
}) {
  return (
    <Dialog open={Boolean(project)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>绑定场景</DialogTitle>
          <DialogDescription>绑定关系只控制项目可用场景范围，不覆盖场景内部配置。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <FormInput label="项目 ID" value={project ? String(project.id) : ''} onChange={() => undefined} />
          <FormInput label="场景 ID" type="number" value={scenarioId} onChange={onScenarioIdChange} />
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

function ProjectDialog({
  open,
  form,
  onOpenChange,
  onFormChange,
  onSubmit,
}: {
  open: boolean
  form: ProjectForm
  onOpenChange: (open: boolean) => void
  onFormChange: (form: ProjectForm) => void
  onSubmit: () => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form.id ? '编辑项目' : '创建项目'}</DialogTitle>
          <DialogDescription>项目只维护上下文元数据，不保存源码地址或本地路径。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <FormInput label="项目标识" value={form.key} onChange={(key) => onFormChange({ ...form, key })} />
          <FormInput label="项目名称" value={form.name} onChange={(name) => onFormChange({ ...form, name })} />
          <FormInput label="展示名称" value={form.displayName || ''} onChange={(displayName) => onFormChange({ ...form, displayName })} />
          <FormInput
            label="默认场景标识"
            value={form.defaultScenarioKey || ''}
            onChange={(defaultScenarioKey) => onFormChange({ ...form, defaultScenarioKey })}
          />
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label>项目说明</Label>
            <Textarea value={form.description || ''} onChange={(event) => onFormChange({ ...form, description: event.target.value })} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>普通标签</Label>
            <TagInput value={form.tagNames} onChange={(tagNames) => onFormChange({ ...form, tagNames })} placeholder="回车或逗号添加" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>技术栈标签</Label>
            <TagInput
              value={form.techStackNames}
              onChange={(techStackNames) => onFormChange({ ...form, techStackNames })}
              placeholder="例如 Java, Spring Boot"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={() => void onSubmit()}>{form.id ? '保存' : '创建'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FormInput({
  label,
  type = 'text',
  value,
  onChange,
}: {
  label: string
  type?: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} readOnly={label === '项目 ID'} />
    </div>
  )
}

function parseStatus(value: string): CommonStatus | undefined {
  if (value === String(STATUS_ENABLE)) {
    return STATUS_ENABLE
  }
  if (value === String(STATUS_DISABLE)) {
    return STATUS_DISABLE
  }
  return undefined
}
