# 技能配置批量更新与 Sonner 提示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现技能配置页的统一检查更新入口、行内“有更新”直更交互，并把操作反馈迁移到 shadcn Sonner。

**Architecture:** 后端接口保持不变，由 `SkillsPage` 编排现有单源检查与应用更新 API。`SkillSourcePanel` 只负责展示来源行状态和转发用户动作。`Toaster` 在应用根部挂载，技能配置页通过 `toast` 显示短生命周期反馈。

**Tech Stack:** React 19、TypeScript 6、Vite 8、shadcn/ui、Sonner、lucide-react、现有 `@/features/ai-config` API 封装。

## Global Constraints

- 新增或修改的代码注释使用中文，说明设计原因、适用场景、边界条件和调用注意事项。
- 不新增后端批量接口；批量检查由前端调用现有 `checkSkillSourceUpdate(source.id)` 编排。
- 技能配置页短生命周期操作反馈使用 Sonner，不再在页面内容区嵌入 `error` / `notice` Alert。
- 点击“有更新”后直接应用该 Source 的全部可应用 Entry。
- 保留用户已有未提交修改，例如 `.serena/project.yml`，不得回退。
- 前端验证命令从 `frontend/` 执行：`pnpm lint` 和 `pnpm build`。

---

## 文件结构

- Modify: `package.json`，由 shadcn CLI 加入 Sonner 运行依赖。
- Modify: `pnpm-lock.yaml`，记录依赖锁定结果。
- Create: `src/shared/components/ui/sonner.tsx`，承接 shadcn Sonner 组件封装。
- Modify: `src/app/App.tsx`，在应用根部挂载 `<Toaster />`。
- Modify: `src/pages/console/skills/SkillsPage.tsx`，维护批量检查、diff 缓存、直接应用和 toast 反馈。
- Modify: `src/pages/console/skills/components/SkillSourcePanel.tsx`，把每行检查按钮改为行内状态徽标交互。

## Task 1: 接入 Sonner 基础设施

**Files:**
- Modify: `frontend/package.json`
- Modify: `frontend/pnpm-lock.yaml`
- Create: `frontend/src/shared/components/ui/sonner.tsx`
- Modify: `frontend/src/app/App.tsx`

**Interfaces:**
- Consumes: shadcn registry item `@shadcn/sonner`。
- Produces: 根组件中的全局 `Toaster`，页面可从 `sonner` 包导入 `toast`。

- [ ] **Step 1: 添加 shadcn Sonner 组件**

从 `frontend/` 执行：

```bash
pnpm dlx shadcn@latest add @shadcn/sonner
```

期望输出包含：

```text
src/shared/components/ui/sonner.tsx
```

该命令还应更新 `package.json` 和 `pnpm-lock.yaml`。

- [ ] **Step 2: 检查生成组件并补充文件注释**

执行：

```bash
sed -n '1,220p' src/shared/components/ui/sonner.tsx
```

确认文件导出 `Toaster`，并从 `sonner` 导入底层组件。如果生成文件没有项目要求的文件级注释，在顶部加入：

```tsx
/**
 * Sonner 全局提示组件。
 *
 * 该文件承接 shadcn 的 Sonner 封装，适用于短生命周期的操作反馈。
 * 页面只触发 toast，不在局部重复挂载提示容器，避免多页面提示行为分裂。
 */
```

- [ ] **Step 3: 在应用根部挂载 Toaster**

把 `src/app/App.tsx` 调整为：

```tsx
/**
 * 应用根组件。
 *
 * 该文件只负责装配页面入口，为后续接入路由、全局 Provider 和错误边界
 * 预留稳定位置，避免把页面展示与应用级配置混在同一个文件中。
 */
import { RouterProvider } from 'react-router'
import { router } from '@/app/routes/router'
import { Toaster } from '@/shared/components/ui/sonner'

/**
 * 渲染应用路由容器。
 *
 * 页面匹配与跳转状态由 React Router 管理；Sonner 在根部挂载，确保配置页
 * 的短生命周期操作反馈不占用页面主体布局。
 */
function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}

export default App
```

- [ ] **Step 4: 运行基础验证**

执行：

```bash
pnpm lint
```

期望：`App.tsx` 和 `sonner.tsx` 没有新增 lint 错误。

- [ ] **Step 5: 提交本任务**

```bash
git status --short
git add package.json pnpm-lock.yaml src/shared/components/ui/sonner.tsx src/app/App.tsx
git commit -m "接入技能配置提示组件"
```

不要加入 `.serena/project.yml`。

## Task 2: 在 SkillsPage 编排批量检查和直接应用

**Files:**
- Modify: `frontend/src/pages/console/skills/SkillsPage.tsx`

**Interfaces:**
- Consumes:
  - `listSkillSources(): Promise<SkillSource[]>`
  - `listSkillSourceEntries(sourceId: number): Promise<SkillEntry[]>`
  - `listInstalledSkills(): Promise<InstalledSkill[]>`
  - `checkSkillSourceUpdate(sourceId: number): Promise<SkillSourceDiff>`
  - `applySkillSourceUpdate(body: ApplySkillSourceUpdateRequest): Promise<boolean>`
- Produces:
  - `SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'`
  - `checkAllSources(): Promise<void>`
  - `applySourceUpdate(source: SkillSource): Promise<void>`
  - `sourceStates: Record<number, SkillSourceInlineState>`

- [ ] **Step 1: 调整导入和状态类型**

在 `src/pages/console/skills/SkillsPage.tsx` 中移除 `Alert`、`AlertDescription`、`AlertTitle`、`SkillUpdateDiffDrawer` 以及旧 diff 抽屉专用状态。

添加导入：

```tsx
import { GitBranchPlus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
```

在 `type SkillView` 附近添加：

```tsx
type SkillView = 'sources' | 'installed'

type SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'
```

- [ ] **Step 2: 用操作态替换页面 Alert 状态**

移除：

```tsx
const [error, setError] = useState('')
const [notice, setNotice] = useState('')
const [diffDrawerOpen, setDiffDrawerOpen] = useState(false)
const [diff, setDiff] = useState<SkillSourceDiff | undefined>()
const [diffSource, setDiffSource] = useState<SkillSource | undefined>()
const [applying, setApplying] = useState(false)
```

添加：

```tsx
const [checkingSourceIds, setCheckingSourceIds] = useState<Set<number>>(() => new Set())
const [applyingSourceIds, setApplyingSourceIds] = useState<Set<number>>(() => new Set())
const [sourceDiffs, setSourceDiffs] = useState<Record<number, SkillSourceDiff>>({})
const [sourceStates, setSourceStates] = useState<Record<number, SkillSourceInlineState>>({})
```

- [ ] **Step 3: 添加状态辅助函数**

在 `loadSources` 前添加：

```tsx
const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

const setSourceState = useCallback((sourceId: number, state: SkillSourceInlineState) => {
  setSourceStates((current) => ({ ...current, [sourceId]: state }))
}, [])

const addCheckingSource = useCallback((sourceId: number) => {
  setCheckingSourceIds((current) => new Set(current).add(sourceId))
}, [])

const removeCheckingSource = useCallback((sourceId: number) => {
  setCheckingSourceIds((current) => {
    const next = new Set(current)
    next.delete(sourceId)
    return next
  })
}, [])

const addApplyingSource = useCallback((sourceId: number) => {
  setApplyingSourceIds((current) => new Set(current).add(sourceId))
}, [])

const removeApplyingSource = useCallback((sourceId: number) => {
  setApplyingSourceIds((current) => {
    const next = new Set(current)
    next.delete(sourceId)
    return next
  })
}, [])
```

- [ ] **Step 4: 把现有错误与成功反馈迁移到 Sonner**

把 `loadSources`、`loadInstalledSkills`、`submitSourceForm`、`selectSource`、`rollbackInstalledSkill`、`editDirectory` 中的 `setError` / `setNotice` 替换为：

```tsx
toast.error(errorMessage(err, '加载 Skill Source 失败'))
```

导入成功使用：

```tsx
toast.success('Skill Source 已导入，可以在列表中查看条目并检查更新。')
```

目录编辑入口预留使用：

```tsx
toast.info(`${skill.name} 的目录编辑入口已定位；下一步会接文件树和 Monaco 编辑器。`)
```

- [ ] **Step 5: 实现单个来源检查函数**

添加：

```tsx
const checkSingleSource = useCallback(async (source: SkillSource) => {
  addCheckingSource(source.id)
  setSourceState(source.id, 'checking')
  try {
    const nextDiff = await checkSkillSourceUpdate(source.id)
    setSourceDiffs((current) => ({ ...current, [source.id]: nextDiff }))
    setSourceState(source.id, nextDiff.updateAvailable ? 'updateAvailable' : 'current')
    return { source, diff: nextDiff, failed: false }
  } catch (err) {
    setSourceState(source.id, 'failed')
    toast.error(`${source.name} 检查更新失败：${errorMessage(err, '未知错误')}`)
    return { source, failed: true }
  } finally {
    removeCheckingSource(source.id)
  }
}, [addCheckingSource, removeCheckingSource, setSourceState])
```

- [ ] **Step 6: 实现全部来源检查函数**

添加：

```tsx
const checkAllSources = async () => {
  if (sources.length === 0 || checkingSourceIds.size > 0) {
    return
  }
  const results = await Promise.all(sources.map((source) => checkSingleSource(source)))
  const failedCount = results.filter((result) => result.failed).length
  const updateCount = results.filter((result) => result.diff?.updateAvailable).length
  await loadSources()
  if (selectedSourceId) {
    setSourceEntries(await listSkillSourceEntries(selectedSourceId))
  }
  if (failedCount > 0) {
    toast.info(`检查完成：${updateCount} 个来源有更新，${failedCount} 个来源检查失败。`)
    return
  }
  toast.success(updateCount > 0 ? `检查完成：${updateCount} 个来源有更新。` : '检查完成：所有 Skill Source 均为最新。')
}
```

- [ ] **Step 7: 实现“有更新”直接应用函数**

添加：

```tsx
const applySourceUpdate = async (source: SkillSource) => {
  const cachedDiff = sourceDiffs[source.id]
  if (!cachedDiff?.targetCommitSha) {
    toast.error('缺少目标版本，无法应用更新。请重新检查更新。')
    setSourceState(source.id, 'failed')
    return
  }
  const entryIds = cachedDiff.entries
    .map((entry) => entry.entryId)
    .filter((entryId): entryId is number => typeof entryId === 'number')
  if (entryIds.length === 0) {
    toast.error('没有可应用的 Skill Entry。')
    setSourceState(source.id, 'current')
    return
  }
  addApplyingSource(source.id)
  setSourceState(source.id, 'applying')
  try {
    await applySkillSourceUpdate({ sourceId: source.id, targetCommitSha: cachedDiff.targetCommitSha, entryIds })
    setSourceState(source.id, 'current')
    setSourceDiffs((current) => {
      const next = { ...current }
      delete next[source.id]
      return next
    })
    toast.success(`${source.name} 已应用更新。`)
    await loadSources()
    await loadInstalledSkills()
    if (selectedSourceId === source.id) {
      setSourceEntries(await listSkillSourceEntries(source.id))
    }
  } catch (err) {
    setSourceState(source.id, 'updateAvailable')
    toast.error(`${source.name} 应用更新失败：${errorMessage(err, '未知错误')}`)
  } finally {
    removeApplyingSource(source.id)
  }
}
```

- [ ] **Step 8: 在 Tab 旁边加入统一检查按钮**

把原来的分段控件容器替换为：

```tsx
<div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
  <Segmented
    value={view}
    options={[
      { label: 'Skill Sources', value: 'sources' },
      { label: '运行态 Skills', value: 'installed' },
    ]}
    onChange={setView}
    ariaLabel="技能配置视图"
  />
  {view === 'sources' && (
    <Button variant="outline" disabled={sources.length === 0 || checkingSourceIds.size > 0} onClick={() => void checkAllSources()}>
      <RefreshCw data-icon="inline-start" className={checkingSourceIds.size > 0 ? 'animate-spin' : undefined} />
      {checkingSourceIds.size > 0 ? '正在检查' : '检查更新'}
    </Button>
  )}
</div>
```

删除页面内 `error` 和 `notice` 的 `Alert` 渲染块。

- [ ] **Step 9: 向 SkillSourcePanel 传入新状态和回调**

更新 `SkillSourcePanel` 调用：

```tsx
<SkillSourcePanel
  sources={sources}
  selectedSourceId={selectedSourceId}
  entries={sourceEntries}
  loading={sourceLoading}
  sourceStates={sourceStates}
  checkingSourceIds={checkingSourceIds}
  applyingSourceIds={applyingSourceIds}
  onSelectSource={(source) => void selectSource(source)}
  onApplyUpdate={(source) => void applySourceUpdate(source)}
/>
```

- [ ] **Step 10: 验证并提交**

执行：

```bash
pnpm lint
pnpm build
```

通过后提交：

```bash
git status --short
git add src/pages/console/skills/SkillsPage.tsx
git commit -m "实现技能来源批量检查更新"
```

不要加入 `.serena/project.yml`。

## Task 3: 调整 SkillSourcePanel 行内交互

**Files:**
- Modify: `frontend/src/pages/console/skills/components/SkillSourcePanel.tsx`

**Interfaces:**
- Consumes:
  - `sourceStates: Record<number, SkillSourceInlineState>`
  - `checkingSourceIds: Set<number>`
  - `applyingSourceIds: Set<number>`
  - `onApplyUpdate(source: SkillSource): void`
- Produces:
  - 行内状态徽标：`正在检查`、`有更新`、`最新`、`检查失败`、`应用中`
  - 点击 `有更新` 后调用页面层直接应用更新

- [ ] **Step 1: 调整导入**

改为：

```tsx
import { GitBranch, Loader2 } from 'lucide-react'
```

移除 `RefreshCw`。

- [ ] **Step 2: 扩展组件 props**

添加：

```tsx
export type SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'
```

把 `SkillSourcePanelProps` 调整为：

```tsx
export type SkillSourcePanelProps = {
  /** 来源列表。 */
  sources: SkillSource[]
  /** 当前选中的来源 ID。 */
  selectedSourceId?: number
  /** 当前选中来源下的 Entry 列表。 */
  entries: SkillEntry[]
  /** 是否正在加载来源。 */
  loading: boolean
  /** 来源行内操作状态。 */
  sourceStates: Record<number, SkillSourceInlineState>
  /** 正在检查的来源集合，用于禁用重复操作。 */
  checkingSourceIds: Set<number>
  /** 正在应用更新的来源集合，用于禁用重复操作。 */
  applyingSourceIds: Set<number>
  /** 选择来源回调。 */
  onSelectSource: (source: SkillSource) => void
  /** 应用来源更新回调。 */
  onApplyUpdate: (source: SkillSource) => void
}
```

- [ ] **Step 3: 更新组件签名**

使用：

```tsx
export function SkillSourcePanel({
  sources,
  selectedSourceId,
  entries,
  loading,
  sourceStates,
  checkingSourceIds,
  applyingSourceIds,
  onSelectSource,
  onApplyUpdate,
}: SkillSourcePanelProps) {
```

- [ ] **Step 4: 替换来源行状态和操作列**

在 `sources.map` 内计算：

```tsx
const inlineState = sourceStates[source.id] || 'idle'
const checking = checkingSourceIds.has(source.id)
const applying = applyingSourceIds.has(source.id)
```

状态列改为：

```tsx
<TableCell>
  <SourceStatusBadge source={source} inlineState={inlineState} checking={checking} applying={applying} onApplyUpdate={onApplyUpdate} />
</TableCell>
```

操作列只保留“查看条目”：

```tsx
<TableCell>
  <div className="flex justify-end gap-2">
    <Button variant="outline" size="sm" onClick={() => onSelectSource(source)}>
      <GitBranch data-icon="inline-start" />
      查看条目
    </Button>
  </div>
</TableCell>
```

- [ ] **Step 5: 替换 SourceStatusBadge**

使用：

```tsx
/**
 * 渲染 Skill Source 状态徽标。
 *
 * 行内操作态优先于后端持久状态，保证批量检查和应用更新期间能立即给出反馈。
 * 只有“有更新”允许点击，避免检查中或应用中重复触发远端请求。
 */
function SourceStatusBadge({
  source,
  inlineState,
  checking,
  applying,
  onApplyUpdate,
}: {
  source: SkillSource
  inlineState: SkillSourceInlineState
  checking: boolean
  applying: boolean
  onApplyUpdate: (source: SkillSource) => void
}) {
  if (checking || inlineState === 'checking') {
    return (
      <Badge variant="secondary" className="gap-1">
        <Loader2 className="size-3 animate-spin" />
        正在检查
      </Badge>
    )
  }
  if (applying || inlineState === 'applying') {
    return (
      <Badge variant="secondary" className="gap-1">
        <Loader2 className="size-3 animate-spin" />
        应用中
      </Badge>
    )
  }
  if (inlineState === 'updateAvailable' || source.scanStatus === 'UPDATE_AVAILABLE') {
    return (
      <button type="button" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onApplyUpdate(source)}>
        <Badge className="cursor-pointer">有更新</Badge>
      </button>
    )
  }
  if (inlineState === 'failed' || source.scanStatus === 'CHECK_FAILED') {
    return <Badge variant="destructive">检查失败</Badge>
  }
  const variant = source.scanStatus === 'CONFLICT' ? 'destructive' : 'secondary'
  return <Badge variant={variant}>{SKILL_SOURCE_STATUS_LABELS[source.scanStatus] || source.scanStatus}</Badge>
}
```

- [ ] **Step 6: 验证并提交**

执行：

```bash
pnpm lint
pnpm build
```

通过后提交：

```bash
git status --short
git add src/pages/console/skills/components/SkillSourcePanel.tsx
git commit -m "调整技能来源更新状态交互"
```

不要加入 `.serena/project.yml`。

## Task 4: 最终集成验证

**Files:**
- Verify: `frontend/src/app/App.tsx`
- Verify: `frontend/src/pages/console/skills/SkillsPage.tsx`
- Verify: `frontend/src/pages/console/skills/components/SkillSourcePanel.tsx`
- Verify: `frontend/package.json`
- Verify: `frontend/pnpm-lock.yaml`

**Interfaces:**
- Consumes: Task 1 到 Task 3 的全部结果。
- Produces: 可交付的技能配置批量更新交互。

- [ ] **Step 1: 检查工作区范围**

执行：

```bash
git status --short
```

期望只剩用户原有未提交文件：

```text
 M .serena/project.yml
```

- [ ] **Step 2: 执行最终静态验证**

执行：

```bash
pnpm lint
pnpm build
```

期望：两个命令都通过。

- [ ] **Step 3: 执行本地 UI 冒烟验证**

执行：

```bash
pnpm dev
```

访问 `/console/skills`，确认：

- `Skill Sources` 视图的 Tab 旁边出现“检查更新”按钮。
- 行级“检查更新”按钮已移除。
- 批量检查期间行内显示“正在检查”。
- 有更新的来源显示可点击“有更新”。
- 点击“有更新”后直接应用更新，并显示 Sonner 成功提示。
- 接口失败时显示 Sonner 错误提示，页面主体不出现内嵌错误条。

- [ ] **Step 4: 清理验证引入的临时状态**

如果冒烟验证没有产生文件变化，跳过提交。如果修复了验证发现的小问题，提交：

```bash
git add <changed-files>
git commit -m "修正技能配置更新验证问题"
```

## Self-Review

- 需求覆盖：计划覆盖统一检查入口、前端批量编排、行内状态、点击“有更新”直接应用、Sonner 接入、删除页面内 Alert、验证命令和不触碰用户已有改动。
- 占位扫描：计划中没有未决项、未指定步骤或空泛实现要求。
- 类型一致性：`SkillSourceInlineState`、`sourceStates`、`checkingSourceIds`、`applyingSourceIds`、`sourceDiffs`、`checkAllSources`、`applySourceUpdate` 在被消费前已经定义。
