# AI Gateway Console Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first AI Gateway admin console frontend with authenticated routing, `ofetch` API wrappers, CRUD screens for Project / Scenario / Skill / Capability, relation binding dialogs, and a `prepare-context` debug page.

**Architecture:** Keep routing in `src/app/routes`, page shells in `src/pages/console`, reusable console primitives in `src/features/ai-config/components`, and all backend calls behind `src/features/ai-config/api`. The HTTP layer unwraps backend `CommonResult<T>` responses and centralizes token injection, API base URL, and `401` handling.

**Tech Stack:** Vite, React 19, TypeScript, React Router 8, Tailwind v4, shadcn/ui, lucide-react, `unjs/ofetch`.

## Global Constraints

- All user-facing explanations and comments must be in Simplified Chinese.
- The console is a backend admin interface, not a marketing page.
- Use a traditional left sidebar plus right content layout.
- The left sidebar must support collapsed and expanded states.
- Use real backend APIs, not mock data.
- Use `ofetch` for requests.
- Add `.env.development` with `VITE_API_BASE_URL=http://localhost:8080`.
- Use `localStorage.ai_gateway_token = "dev-token"` for the first simulated login flow.
- Request wrappers must inject `Authorization: Bearer <token>` when a token exists.
- Do not implement real authentication, RBAC, object deletion, audit pages, tool invocation pages, or a standalone tag management page.
- Forms should use tag text input for `tagNames` and `techStackNames`.
- Validate with `pnpm build` and `pnpm lint`.
- Keep existing untracked `.agents/`, `.serena/`, and `skills-lock.json` untouched unless the user explicitly changes scope.

---

## File Structure

Create or modify these files:

- Modify: `package.json` to add `ofetch`.
- Create: `.env.development`.
- Create: `src/shared/api/types.ts`, `src/shared/api/token.ts`, `src/shared/api/http.ts`.
- Modify: `src/pages/login/LoginPage.tsx`.
- Modify: `src/app/routes/router.tsx`.
- Create: `src/pages/console/ConsoleLayout.tsx`.
- Create: `src/pages/console/projects/ProjectsPage.tsx`.
- Create: `src/pages/console/scenarios/ScenariosPage.tsx`.
- Create: `src/pages/console/skills/SkillsPage.tsx`.
- Create: `src/pages/console/capabilities/CapabilitiesPage.tsx`.
- Create: `src/pages/console/prepare/PrepareContextPage.tsx`.
- Create: `src/features/ai-config/types.ts`.
- Create: `src/features/ai-config/api/projects.ts`.
- Create: `src/features/ai-config/api/scenarios.ts`.
- Create: `src/features/ai-config/api/skills.ts`.
- Create: `src/features/ai-config/api/capabilities.ts`.
- Create: `src/features/ai-config/api/relations.ts`.
- Create: `src/features/ai-config/api/task.ts`.
- Create: `src/features/ai-config/components/ResourcePageShell.tsx`.
- Create: `src/features/ai-config/components/StatusBadge.tsx`.
- Create: `src/features/ai-config/components/TagInput.tsx`.
- Create: `src/features/ai-config/components/KeyValuePanel.tsx`.
- Add shadcn/ui components through CLI if missing: `textarea`, `select`, `dialog`, `table`, `badge`, `separator`, `skeleton`.

---

### Task 1: Request Layer, Environment, and Token Boundary

**Files:**
- Modify: `package.json`
- Create: `.env.development`
- Create: `src/shared/api/types.ts`
- Create: `src/shared/api/token.ts`
- Create: `src/shared/api/http.ts`

**Interfaces:**
- Produces:
  - `ApiError extends Error`
  - `CommonResult<T>`
  - `PageResult<T>`
  - `PageParam`
  - `getToken(): string | null`
  - `setToken(token: string): void`
  - `clearToken(): void`
  - `hasToken(): boolean`
  - `apiGet<T>(url: string, query?: Record<string, unknown>): Promise<T>`
  - `apiPost<T>(url: string, body?: unknown): Promise<T>`
  - `apiPut<T>(url: string, body?: unknown): Promise<T>`
  - `apiDelete<T>(url: string, query?: Record<string, unknown>): Promise<T>`

- [ ] **Step 1: Install ofetch**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm add ofetch
```

Expected: `ofetch` appears under `dependencies` in `package.json`.

- [ ] **Step 2: Create environment file**

Create `.env.development`:

```dotenv
VITE_API_BASE_URL=http://localhost:8080
```

- [ ] **Step 3: Create API response types**

Create `src/shared/api/types.ts`:

```ts
/**
 * 前端 HTTP 类型定义。
 *
 * 该文件集中描述后端统一响应、分页响应和标准化错误，避免业务页面直接依赖
 * `ofetch` 的异常结构。后续后端响应格式变化时，只需要调整请求层。
 */
export type CommonResult<T> = {
  code: number
  data: T
  msg?: string
}

/**
 * 后端分页结果。
 *
 * 当前后端分页字段为 `list` 和 `total`，前端页面只依赖这两个字段渲染列表
 * 与分页摘要。
 */
export type PageResult<T> = {
  list: T[]
  total: number
}

/**
 * 通用分页请求参数。
 *
 * 后端使用 `pageNo` 和 `pageSize`，不要在前端改成 `page` 或 `limit`。
 */
export type PageParam = {
  pageNo: number
  pageSize: number
}

/**
 * 标准化 API 错误。
 *
 * 页面层只需要读取 `message` 和可选 `status`，不直接读取底层响应对象。
 */
export class ApiError extends Error {
  readonly status?: number
  readonly code?: number

  constructor(message: string, options: { status?: number; code?: number } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
  }
}
```

- [ ] **Step 4: Create token helpers**

Create `src/shared/api/token.ts`:

```ts
/**
 * 前端开发态 token 存储。
 *
 * 第一版没有真实认证服务，仍然通过统一 token 边界验证请求 header 注入、
 * 路由守卫和退出流程。真实登录接入时应复用这些函数，不让业务页面直接
 * 操作 localStorage。
 */
const TOKEN_STORAGE_KEY = 'ai_gateway_token'

/**
 * 读取当前访问 token。
 */
export function getToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY)
}

/**
 * 写入当前访问 token。
 */
export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

/**
 * 清理当前访问 token。
 */
export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
}

/**
 * 判断当前是否存在登录态。
 */
export function hasToken(): boolean {
  return Boolean(getToken())
}
```

- [ ] **Step 5: Create ofetch wrapper**

Create `src/shared/api/http.ts`:

```ts
/**
 * 统一 HTTP 请求封装。
 *
 * 该文件是前端调用后端的唯一底层入口，负责 baseURL、token 注入、统一响应
 * 解包和认证失败处理。业务模块只能调用这里暴露的简化方法，不能直接使用
 * `fetch` 或 `ofetch`。
 */
import { ofetch, type FetchError } from 'ofetch'
import { clearToken, getToken } from '@/shared/api/token'
import { ApiError, type CommonResult } from '@/shared/api/types'

const SUCCESS_CODE = 0
const UNAUTHORIZED_STATUS = 401

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

const apiFetch = ofetch.create({
  baseURL: apiBaseUrl,
  onRequest({ options }) {
    const token = getToken()
    if (token) {
      options.headers.set('Authorization', `Bearer ${token}`)
    }
  },
  onResponseError({ response }) {
    if (response.status === UNAUTHORIZED_STATUS) {
      clearToken()
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
  },
})

/**
 * GET 请求。
 */
export function apiGet<T>(url: string, query?: Record<string, unknown>): Promise<T> {
  return request<T>(url, { method: 'GET', query })
}

/**
 * POST 请求。
 */
export function apiPost<T>(url: string, body?: unknown): Promise<T> {
  return request<T>(url, { method: 'POST', body })
}

/**
 * PUT 请求。
 */
export function apiPut<T>(url: string, body?: unknown): Promise<T> {
  return request<T>(url, { method: 'PUT', body })
}

/**
 * DELETE 请求。
 */
export function apiDelete<T>(url: string, query?: Record<string, unknown>): Promise<T> {
  return request<T>(url, { method: 'DELETE', query })
}

async function request<T>(
  url: string,
  options: { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; query?: Record<string, unknown> },
): Promise<T> {
  try {
    const result = await apiFetch<CommonResult<T>>(url, options)
    if (result.code !== SUCCESS_CODE) {
      throw new ApiError(result.msg || '请求失败', { code: result.code })
    }
    return result.data
  } catch (error) {
    throw normalizeError(error)
  }
}

function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  const fetchError = error as FetchError<CommonResult<unknown>>
  const message = fetchError.data?.msg || fetchError.message || '网络请求失败'
  return new ApiError(message, {
    status: fetchError.response?.status,
    code: fetchError.data?.code,
  })
}
```

- [ ] **Step 6: Verify build**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm build
```

Expected: `tsc -b && vite build` succeeds.

- [ ] **Step 7: Commit**

Run:

```bash
git add package.json pnpm-lock.yaml .env.development src/shared/api
git commit -m "新增前端请求封装"
```

Expected: commit succeeds.

---

### Task 2: AI Config Types and Backend API Modules

**Files:**
- Create: `src/features/ai-config/types.ts`
- Create: `src/features/ai-config/api/projects.ts`
- Create: `src/features/ai-config/api/scenarios.ts`
- Create: `src/features/ai-config/api/skills.ts`
- Create: `src/features/ai-config/api/capabilities.ts`
- Create: `src/features/ai-config/api/relations.ts`
- Create: `src/features/ai-config/api/task.ts`

**Interfaces:**
- Consumes: `apiGet`, `apiPost`, `apiPut`, `apiDelete`, `PageParam`, `PageResult`
- Produces:
  - `pageProjects`, `getProject`, `createProject`, `updateProject`, `updateProjectStatus`
  - `pageScenarios`, `getScenario`, `createScenario`, `updateScenario`, `updateScenarioStatus`
  - `pageSkills`, `getSkill`, `createSkill`, `updateSkill`, `updateSkillStatus`
  - `pageCapabilities`, `getCapability`, `createCapability`, `updateCapability`, `updateCapabilityStatus`
  - `bindProjectScenario`, `unbindProjectScenario`, `bindScenarioCapability`, `unbindScenarioCapability`
  - `prepareTaskContext`

- [ ] **Step 1: Create domain types**

Create `src/features/ai-config/types.ts`:

```ts
/**
 * AI 配置模块类型。
 *
 * 这些类型与后端 VO 字段保持一致，页面层通过类型表达接口契约，避免在组件
 * 内部散落字符串字段和魔法值。
 */
import type { PageParam } from '@/shared/api/types'

export const STATUS_ENABLE = 1
export const STATUS_DISABLE = 0

export const SKILL_TYPES = ['PROMPT', 'SOP', 'WORKFLOW', 'KNOWLEDGE', 'CLIENT_INSTRUCTION'] as const
export const CONTENT_FORMATS = ['MARKDOWN', 'YAML', 'JSON', 'TEXT'] as const
export const CAPABILITY_TYPES = ['SKILL', 'WORKFLOW_SKILL', 'HTTP_TOOL'] as const
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const

export type CommonStatus = typeof STATUS_ENABLE | typeof STATUS_DISABLE
export type SkillType = (typeof SKILL_TYPES)[number]
export type ContentFormat = (typeof CONTENT_FORMATS)[number]
export type CapabilityType = (typeof CAPABILITY_TYPES)[number]
export type RiskLevel = (typeof RISK_LEVELS)[number]

export type UpdateStatusRequest = {
  id: number
  status: CommonStatus
}

export type TagFields = {
  tagNames: string[]
  techStackNames: string[]
}

export type AiProject = TagFields & {
  id: number
  key: string
  name: string
  displayName?: string
  description?: string
  defaultScenarioKey?: string
  status: CommonStatus
}

export type AiProjectCreateRequest = TagFields & {
  key: string
  name: string
  displayName?: string
  description?: string
  defaultScenarioKey?: string
}

export type AiProjectUpdateRequest = AiProjectCreateRequest & {
  id: number
}

export type AiProjectPageRequest = PageParam & {
  keyword?: string
  status?: CommonStatus
}

export type AiScenario = TagFields & {
  id: number
  key: string
  name: string
  description?: string
  defaultWorkflowKey?: string
  priority?: number
  status: CommonStatus
}

export type AiScenarioCreateRequest = TagFields & {
  key: string
  name: string
  description?: string
  defaultWorkflowKey?: string
  priority?: number
}

export type AiScenarioUpdateRequest = AiScenarioCreateRequest & {
  id: number
}

export type AiScenarioPageRequest = PageParam & {
  keyword?: string
  status?: CommonStatus
}

export type AiSkill = TagFields & {
  id: number
  key: string
  name: string
  type: SkillType
  version: string
  content: string
  contentFormat: ContentFormat
  status: CommonStatus
}

export type AiSkillCreateRequest = TagFields & {
  key: string
  name: string
  type: SkillType
  version: string
  content: string
  contentFormat: ContentFormat
}

export type AiSkillUpdateRequest = AiSkillCreateRequest & {
  id: number
}

export type AiSkillPageRequest = PageParam & {
  keyword?: string
  type?: SkillType
  status?: CommonStatus
}

export type AiCapability = TagFields & {
  id: number
  key: string
  name: string
  type: CapabilityType
  refId: number
  description?: string
  riskLevel: RiskLevel
  status: CommonStatus
}

export type AiCapabilityCreateRequest = TagFields & {
  key: string
  name: string
  type: CapabilityType
  refId: number
  description?: string
  riskLevel: RiskLevel
}

export type AiCapabilityUpdateRequest = AiCapabilityCreateRequest & {
  id: number
}

export type AiCapabilityPageRequest = PageParam & {
  keyword?: string
  type?: CapabilityType
  riskLevel?: RiskLevel
  status?: CommonStatus
}

export type ProjectScenarioBindRequest = {
  projectId: number
  scenarioId: number
}

export type ScenarioCapabilityBindRequest = {
  scenarioId: number
  capabilityId: number
  priority?: number
}

export type PrepareTaskContextRequest = {
  projectKey: string
  task: string
  clientType: string
  explicitScenarioKey?: string
}

export type PreparedTaskContext = {
  project?: { key: string; displayName?: string }
  scenario?: { key: string; name: string }
  skills: Array<{ key: string; version: string; content: string }>
  workflow?: { key: string; content: string }
  availableCapabilities: Array<{ key: string; name: string; type: string; riskLevel: string }>
  blockedCapabilities: Array<{ key: string; name: string; riskLevel: string; reason: string }>
  instructions: string
}
```

- [ ] **Step 2: Create project API**

Create `src/features/ai-config/api/projects.ts`:

```ts
/**
 * Project 配置 API。
 *
 * 该文件只描述 Project 后端接口，不处理页面状态，方便多个页面或弹窗复用。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiProject,
  AiProjectCreateRequest,
  AiProjectPageRequest,
  AiProjectUpdateRequest,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

export function pageProjects(query: AiProjectPageRequest): Promise<PageResult<AiProject>> {
  return apiGet('/admin/ai/projects/page', query)
}

export function getProject(id: number): Promise<AiProject> {
  return apiGet('/admin/ai/projects/get', { id })
}

export function createProject(body: AiProjectCreateRequest): Promise<number> {
  return apiPost('/admin/ai/projects/create', body)
}

export function updateProject(body: AiProjectUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/projects/update', body)
}

export function updateProjectStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/projects/update-status', body)
}
```

- [ ] **Step 3: Create scenario API**

Create `src/features/ai-config/api/scenarios.ts` with the same shape:

```ts
/**
 * Scenario 配置 API。
 */
import { apiGet, apiPost, apiPut } from '@/shared/api/http'
import type { PageResult } from '@/shared/api/types'
import type {
  AiScenario,
  AiScenarioCreateRequest,
  AiScenarioPageRequest,
  AiScenarioUpdateRequest,
  UpdateStatusRequest,
} from '@/features/ai-config/types'

export function pageScenarios(query: AiScenarioPageRequest): Promise<PageResult<AiScenario>> {
  return apiGet('/admin/ai/scenarios/page', query)
}

export function getScenario(id: number): Promise<AiScenario> {
  return apiGet('/admin/ai/scenarios/get', { id })
}

export function createScenario(body: AiScenarioCreateRequest): Promise<number> {
  return apiPost('/admin/ai/scenarios/create', body)
}

export function updateScenario(body: AiScenarioUpdateRequest): Promise<boolean> {
  return apiPut('/admin/ai/scenarios/update', body)
}

export function updateScenarioStatus(body: UpdateStatusRequest): Promise<boolean> {
  return apiPut('/admin/ai/scenarios/update-status', body)
}
```

- [ ] **Step 4: Create skill, capability, relation, and task APIs**

Use these endpoints exactly:

```ts
// skills.ts
pageSkills -> GET /admin/ai/skills/page
getSkill -> GET /admin/ai/skills/get?id=1
createSkill -> POST /admin/ai/skills/create
updateSkill -> PUT /admin/ai/skills/update
updateSkillStatus -> PUT /admin/ai/skills/update-status

// capabilities.ts
pageCapabilities -> GET /admin/ai/capabilities/page
getCapability -> GET /admin/ai/capabilities/get?id=1
createCapability -> POST /admin/ai/capabilities/create
updateCapability -> PUT /admin/ai/capabilities/update
updateCapabilityStatus -> PUT /admin/ai/capabilities/update-status

// relations.ts
bindProjectScenario -> POST /admin/ai/projects/scenarios/bind
unbindProjectScenario -> DELETE /admin/ai/projects/scenarios/unbind?projectId=1&scenarioId=2
bindScenarioCapability -> POST /admin/ai/scenarios/capabilities/bind
unbindScenarioCapability -> DELETE /admin/ai/scenarios/capabilities/unbind?scenarioId=2&capabilityId=3

// task.ts
prepareTaskContext -> POST /app/ai/task/prepare-context
```

Expected signatures:

```ts
export function bindProjectScenario(body: ProjectScenarioBindRequest): Promise<boolean>
export function unbindProjectScenario(body: ProjectScenarioBindRequest): Promise<boolean>
export function bindScenarioCapability(body: ScenarioCapabilityBindRequest): Promise<boolean>
export function unbindScenarioCapability(body: Pick<ScenarioCapabilityBindRequest, 'scenarioId' | 'capabilityId'>): Promise<boolean>
export function prepareTaskContext(body: PrepareTaskContextRequest): Promise<PreparedTaskContext>
```

- [ ] **Step 5: Verify build**

Run:

```bash
pnpm build
```

Expected: build succeeds.

- [ ] **Step 6: Commit**

Run:

```bash
git add src/features/ai-config
git commit -m "新增 AI 配置接口类型"
```

Expected: commit succeeds.

---

### Task 3: Login Flow, Route Guard, and Console Layout

**Files:**
- Modify: `src/pages/login/LoginPage.tsx`
- Modify: `src/app/routes/router.tsx`
- Create: `src/pages/console/ConsoleLayout.tsx`

**Interfaces:**
- Consumes: `setToken`, `clearToken`, `hasToken`
- Produces: authenticated `/console/*` layout and `/login` route.

- [ ] **Step 1: Update login success flow**

In `LoginPage.tsx`, import navigation and token helper:

```ts
import { useNavigate } from 'react-router'
import { setToken } from '@/shared/api/token'
```

Inside `LoginFormPanel`, add:

```ts
const navigate = useNavigate()
```

Replace successful login handling with:

```ts
setToken('dev-token')
setIsLoginSuccessful(true)
setFormMessage('登录成功，正在进入控制台。')
navigate('/console/projects')
```

- [ ] **Step 2: Create console layout**

Create `src/pages/console/ConsoleLayout.tsx`:

```tsx
/**
 * 管理台布局。
 *
 * 该布局提供 AI Gateway 后台的稳定框架：左侧可收起导航、右侧内容区和退出
 * 操作。具体资源页面通过 Outlet 渲染，避免每个页面重复实现壳层。
 */
import { useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { Boxes, BrainCircuit, ChevronLeft, ClipboardList, FolderKanban, LogOut, Route, ShieldCheck } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { clearToken, hasToken } from '@/shared/api/token'
import { cn } from '@/shared/lib/utils'

const navItems = [
  { to: '/console/projects', label: 'Project', icon: FolderKanban },
  { to: '/console/scenarios', label: 'Scenario', icon: Route },
  { to: '/console/skills', label: 'Skill', icon: BrainCircuit },
  { to: '/console/capabilities', label: 'Capability', icon: Boxes },
  { to: '/console/prepare', label: 'Prepare', icon: ClipboardList },
]

/**
 * 渲染受保护的控制台布局。
 */
export function ConsoleLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  if (!hasToken()) {
    return <Navigate to="/login" replace />
  }

  const logout = () => {
    clearToken()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-20 flex flex-col border-r border-border bg-sidebar transition-[width] duration-200',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ShieldCheck size={18} />
          </span>
          {!collapsed && <span className="font-semibold text-sidebar-foreground">AI Gateway</span>}
        </div>
        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className={cn(
                  'flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent',
                  active && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
                  collapsed && 'justify-center px-0',
                )}
              >
                <Icon size={18} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>
        <div className="space-y-2 border-t border-sidebar-border p-2">
          <Button variant="ghost" className="w-full justify-start" onClick={() => setCollapsed((value) => !value)}>
            <ChevronLeft className={cn('size-4 transition-transform', collapsed && 'rotate-180')} />
            {!collapsed && <span>收起菜单</span>}
          </Button>
          <Button variant="ghost" className="w-full justify-start" onClick={logout}>
            <LogOut className="size-4" />
            {!collapsed && <span>退出</span>}
          </Button>
        </div>
      </aside>
      <main className={cn('min-h-svh transition-[padding] duration-200', collapsed ? 'pl-16' : 'pl-64')}>
        <Outlet />
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Update routes**

Modify `src/app/routes/router.tsx`:

```tsx
import { Navigate, createBrowserRouter } from 'react-router'
import { ConsoleLayout } from '@/pages/console/ConsoleLayout'
import { LoginPage } from '@/pages/login/LoginPage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { ProjectsPage } from '@/pages/console/projects/ProjectsPage'
import { ScenariosPage } from '@/pages/console/scenarios/ScenariosPage'
import { SkillsPage } from '@/pages/console/skills/SkillsPage'
import { CapabilitiesPage } from '@/pages/console/capabilities/CapabilitiesPage'
import { PrepareContextPage } from '@/pages/console/prepare/PrepareContextPage'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/console/projects" replace /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/console',
    element: <ConsoleLayout />,
    children: [
      { index: true, element: <Navigate to="/console/projects" replace /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'scenarios', element: <ScenariosPage /> },
      { path: 'skills', element: <SkillsPage /> },
      { path: 'capabilities', element: <CapabilitiesPage /> },
      { path: 'prepare', element: <PrepareContextPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
```

Create these temporary page files before running the route build. Later tasks will replace their contents with full pages.

`src/pages/console/projects/ProjectsPage.tsx`:

```tsx
/**
 * Project 配置页面临时入口。
 *
 * 该文件先保证控制台路由可编译，完整列表和表单会在 Project 页面任务中替换。
 */
export function ProjectsPage() {
  return <div className="p-6">Project 配置</div>
}
```

`src/pages/console/scenarios/ScenariosPage.tsx`:

```tsx
/**
 * Scenario 配置页面临时入口。
 */
export function ScenariosPage() {
  return <div className="p-6">Scenario 配置</div>
}
```

`src/pages/console/skills/SkillsPage.tsx`:

```tsx
/**
 * Skill 配置页面临时入口。
 */
export function SkillsPage() {
  return <div className="p-6">Skill 配置</div>
}
```

`src/pages/console/capabilities/CapabilitiesPage.tsx`:

```tsx
/**
 * Capability 配置页面临时入口。
 */
export function CapabilitiesPage() {
  return <div className="p-6">Capability 配置</div>
}
```

`src/pages/console/prepare/PrepareContextPage.tsx`:

```tsx
/**
 * 任务上下文调试页面临时入口。
 */
export function PrepareContextPage() {
  return <div className="p-6">Prepare Context 调试</div>
}
```

- [ ] **Step 4: Verify build and commit**

Run:

```bash
pnpm build
pnpm lint
git add src/pages/login/LoginPage.tsx src/app/routes/router.tsx src/pages/console
git commit -m "新增控制台路由和布局"
```

Expected: build and lint succeed, then commit succeeds.

---

### Task 4: Shared Console Components

**Files:**
- Create: `src/features/ai-config/components/ResourcePageShell.tsx`
- Create: `src/features/ai-config/components/StatusBadge.tsx`
- Create: `src/features/ai-config/components/TagInput.tsx`
- Create: `src/features/ai-config/components/KeyValuePanel.tsx`

**Interfaces:**
- Produces shared components for all resource pages.

- [ ] **Step 1: Add missing shadcn components**

Run:

```bash
pnpm shadcn add textarea select dialog table badge separator skeleton
```

Expected: new files appear in `src/shared/components/ui`.

- [ ] **Step 2: Create ResourcePageShell**

Create a shell component with this interface:

```tsx
export type ResourcePageShellProps = {
  title: string
  description: string
  actions?: React.ReactNode
  children: React.ReactNode
}
```

It must render a page header, optional actions, and a bordered content area using semantic shadcn colors.

- [ ] **Step 3: Create StatusBadge**

Interface:

```tsx
export function StatusBadge({ status }: { status: 0 | 1 })
```

Behavior:

- `1` renders `启用`.
- `0` renders `禁用`.
- Use `Badge` with neutral styling.

- [ ] **Step 4: Create TagInput**

Interface:

```tsx
export function TagInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
})
```

Behavior:

- User types text and presses Enter to add a tag.
- Comma-separated input also adds multiple tags.
- Duplicate and blank tags are removed.
- Each tag renders with a small remove button.

- [ ] **Step 5: Create KeyValuePanel**

Interface:

```tsx
export type KeyValueItem = {
  label: string
  value?: React.ReactNode
}

export function KeyValuePanel({ items }: { items: KeyValueItem[] })
```

Use it in `prepare-context` output sections.

- [ ] **Step 6: Verify and commit**

Run:

```bash
pnpm build
pnpm lint
git add src/shared/components/ui src/features/ai-config/components
git commit -m "新增控制台共享组件"
```

Expected: build and lint succeed, then commit succeeds.

---

### Task 5: Project and Scenario Management Pages

**Files:**
- Create or replace: `src/pages/console/projects/ProjectsPage.tsx`
- Create or replace: `src/pages/console/scenarios/ScenariosPage.tsx`

**Interfaces:**
- Consumes: project and scenario APIs, `ResourcePageShell`, `StatusBadge`, `TagInput`
- Produces working Project and Scenario list/create/update/status pages.

- [ ] **Step 1: Implement ProjectsPage state**

Required state:

```ts
const [pageNo, setPageNo] = useState(1)
const [keyword, setKeyword] = useState('')
const [status, setStatus] = useState<CommonStatus | undefined>()
const [data, setData] = useState<PageResult<AiProject>>({ list: [], total: 0 })
const [loading, setLoading] = useState(false)
const [error, setError] = useState('')
const [editing, setEditing] = useState<AiProject | null>(null)
const [dialogOpen, setDialogOpen] = useState(false)
```

Load data with:

```ts
await pageProjects({ pageNo, pageSize: 10, keyword, status })
```

- [ ] **Step 2: Implement ProjectsPage UI**

UI requirements:

- Header title: `Project 配置`
- Description: `维护项目元数据、默认场景、普通标签和技术栈标签。`
- Table columns: `key`, `name`, `displayName`, `defaultScenarioKey`, `status`, actions.
- Actions: edit, enable/disable.
- Dialog fields: key, name, displayName, description, defaultScenarioKey, tagNames, techStackNames.
- Empty state includes `创建 Project` button.

- [ ] **Step 3: Implement ScenariosPage**

Mirror ProjectsPage with these differences:

- Header title: `Scenario 配置`
- Description: `维护研发任务场景、默认工作流、优先级和适用技术栈。`
- Table columns: `key`, `name`, `defaultWorkflowKey`, `priority`, `status`, actions.
- Dialog fields: key, name, description, defaultWorkflowKey, priority, tagNames, techStackNames.
- API calls: `pageScenarios`, `createScenario`, `updateScenario`, `updateScenarioStatus`.

- [ ] **Step 4: Verify and commit**

Run:

```bash
pnpm build
pnpm lint
git add src/pages/console/projects src/pages/console/scenarios
git commit -m "实现项目和场景管理页面"
```

Expected: build and lint succeed, then commit succeeds.

---

### Task 6: Skill and Capability Management Pages

**Files:**
- Create or replace: `src/pages/console/skills/SkillsPage.tsx`
- Create or replace: `src/pages/console/capabilities/CapabilitiesPage.tsx`

**Interfaces:**
- Consumes: skill and capability APIs, constants from `types.ts`
- Produces working Skill and Capability management pages.

- [ ] **Step 1: Implement SkillsPage**

UI requirements:

- Header title: `Skill 配置`
- Description: `维护可返回给客户端阅读的提示词、SOP、工作流和知识内容。`
- Filter: keyword, type, status.
- Table columns: key, name, type, version, contentFormat, status, actions.
- Dialog fields: key, name, type, version, contentFormat, content, tagNames, techStackNames.
- `content` uses `Textarea`.
- `type` options: `PROMPT`, `SOP`, `WORKFLOW`, `KNOWLEDGE`, `CLIENT_INSTRUCTION`.
- `contentFormat` options: `MARKDOWN`, `YAML`, `JSON`, `TEXT`.

- [ ] **Step 2: Implement CapabilitiesPage**

UI requirements:

- Header title: `Capability 配置`
- Description: `维护统一能力索引、引用对象和风险等级。`
- Filter: keyword, type, riskLevel, status.
- Table columns: key, name, type, refId, riskLevel, status, actions.
- Dialog fields: key, name, type, refId, description, riskLevel, tagNames, techStackNames.
- `type` options: `SKILL`, `WORKFLOW_SKILL`, `HTTP_TOOL`.
- `riskLevel` options: `low`, `medium`, `high`, `critical`.

- [ ] **Step 3: Verify and commit**

Run:

```bash
pnpm build
pnpm lint
git add src/pages/console/skills src/pages/console/capabilities
git commit -m "实现技能和能力管理页面"
```

Expected: build and lint succeed, then commit succeeds.

---

### Task 7: Relation Binding Dialogs

**Files:**
- Modify: `src/pages/console/projects/ProjectsPage.tsx`
- Modify: `src/pages/console/scenarios/ScenariosPage.tsx`
- Modify: `src/features/ai-config/api/relations.ts`

**Interfaces:**
- Consumes: relation APIs plus scenario and capability page APIs.
- Produces Project-Scenario and Scenario-Capability binding actions.

- [ ] **Step 1: Add Project-Scenario bind action**

In `ProjectsPage`, add a row action `绑定场景`.

Dialog fields:

- `projectId` readonly from selected row.
- `scenarioId` numeric input.

Submit calls:

```ts
await bindProjectScenario({ projectId: selectedProject.id, scenarioId })
```

Unbind calls:

```ts
await unbindProjectScenario({ projectId: selectedProject.id, scenarioId })
```

- [ ] **Step 2: Add Scenario-Capability bind action**

In `ScenariosPage`, add a row action `绑定能力`.

Dialog fields:

- `scenarioId` readonly from selected row.
- `capabilityId` numeric input.
- `priority` numeric input.

Submit calls:

```ts
await bindScenarioCapability({ scenarioId: selectedScenario.id, capabilityId, priority })
```

Unbind calls:

```ts
await unbindScenarioCapability({ scenarioId: selectedScenario.id, capabilityId })
```

- [ ] **Step 3: Verify and commit**

Run:

```bash
pnpm build
pnpm lint
git add src/pages/console/projects/ProjectsPage.tsx src/pages/console/scenarios/ScenariosPage.tsx src/features/ai-config/api/relations.ts
git commit -m "实现配置关系绑定入口"
```

Expected: build and lint succeed, then commit succeeds.

---

### Task 8: Prepare Context Debug Page

**Files:**
- Create or replace: `src/pages/console/prepare/PrepareContextPage.tsx`

**Interfaces:**
- Consumes: `prepareTaskContext`
- Produces a debug page for `/app/ai/task/prepare-context`.

- [ ] **Step 1: Implement form state**

Use this initial state:

```ts
const [form, setForm] = useState<PrepareTaskContextRequest>({
  projectKey: '',
  task: '',
  clientType: 'codex',
  explicitScenarioKey: '',
})
```

- [ ] **Step 2: Implement submit flow**

Submit calls:

```ts
const result = await prepareTaskContext({
  ...form,
  explicitScenarioKey: form.explicitScenarioKey?.trim() || undefined,
})
```

Show inline error if `projectKey`, `task`, or `clientType` is blank before calling the API.

- [ ] **Step 3: Render result**

Render sections:

- Project and Scenario via `KeyValuePanel`.
- Skills as content blocks with key and version.
- Workflow as a content block if present.
- Available capabilities as a compact list.
- Blocked capabilities with risk level and reason.
- Instructions as a bordered text block.

- [ ] **Step 4: Verify and commit**

Run:

```bash
pnpm build
pnpm lint
git add src/pages/console/prepare/PrepareContextPage.tsx
git commit -m "实现任务上下文调试页面"
```

Expected: build and lint succeed, then commit succeeds.

---

### Task 9: Final Verification and Smoke Test

**Files:**
- Modify only if verification reveals defects.

**Interfaces:**
- Consumes all previous tasks.
- Produces a verified frontend implementation.

- [ ] **Step 1: Run build**

Run:

```bash
pnpm build
```

Expected: build succeeds.

- [ ] **Step 2: Run lint**

Run:

```bash
pnpm lint
```

Expected: lint succeeds.

- [ ] **Step 3: Start dev server**

Run:

```bash
pnpm dev
```

Expected: Vite prints a local URL such as `http://localhost:5173/`.

- [ ] **Step 4: Browser smoke test**

Manual path:

```text
/login
输入任意有效用户名和密码
点击登录
确认跳转 /console/projects
切换左侧菜单收起和展开
访问 /console/projects
访问 /console/scenarios
访问 /console/skills
访问 /console/capabilities
访问 /console/prepare
```

Expected:

- No blank page.
- Sidebar active state updates.
- Missing backend produces visible error state, not uncaught exception.
- With backend running, page requests include `Authorization: Bearer dev-token`.

- [ ] **Step 5: Final git status**

Run:

```bash
git status --short
```

Expected:

- Only known user-owned untracked files remain if any: `.agents/`, `.serena/`, `skills-lock.json`.
- No uncommitted implementation files.

- [ ] **Step 6: Commit verification fixes if needed**

If Step 1 to Step 4 required fixes, run:

```bash
git add <changed-files>
git commit -m "修复控制台前端验证问题"
```

Expected: commit succeeds.

---

## Self-Review

Spec coverage:

- Request layer and `.env.development`: Task 1.
- Type definitions and backend API modules: Task 2.
- Login token, route guard, and console route structure: Task 3.
- Shared console UI primitives: Task 4.
- Project and Scenario pages: Task 5.
- Skill and Capability pages: Task 6.
- Relation binding dialogs: Task 7.
- `prepare-context` debug page: Task 8.
- Build, lint, and smoke validation: Task 9.

Placeholder scan:

- No incomplete marker words or deferred implementation notes are intentionally left.
- Every endpoint path used in the plan is copied from the backend controller mapping plus existing `/admin` or `/app` package prefix behavior.

Type consistency:

- `CommonStatus` is consistently `0 | 1`.
- Page requests consistently use `pageNo` and `pageSize`.
- Resource API function names match the interfaces listed in Task 2.
