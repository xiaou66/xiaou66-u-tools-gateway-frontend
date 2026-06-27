# AI Gateway Console 前端设计

## 目标

本设计面向 AI Gateway 第一版管理台前端。目标是让管理员可以通过传统后台界面维护 Project、Scenario、Skill、Capability，并通过 `prepare-context` 调试页验证后端配置链路是否可用。

本阶段不做真实认证、复杂权限、审计页面、删除能力和独立标签管理页。登录页继续使用开发态模拟登录，但会写入开发 token，用于验证请求封装和 `Authorization` header 注入。

## 设计读取

这是一个后台管理台，不是营销页。设计语言应偏安静、密集、可扫描，使用 `shadcn/ui`、Tailwind v4、Geist 字体和克制动效。页面应服务配置效率，而不是展示感。

## 页面结构

```mermaid
flowchart LR
  Source["来源: 浏览器 URL"] --> Router["处理: React Router"]
  Router --> Login["状态: /login"]
  Router --> Console["状态: /console/*"]
  Console --> Sidebar["处理: 左侧可收起菜单"]
  Console --> Content["状态: 右侧内容区"]
  Content --> Pages["结果: 配置管理与调试页面"]
  Router --> Fallback["兜底: 未知路由进入 NotFound"]
```

路由结构：

- `/login`：登录页。
- `/`：重定向到 `/console/projects`。
- `/console/projects`：Project 管理。
- `/console/scenarios`：Scenario 管理。
- `/console/skills`：Skill 管理。
- `/console/capabilities`：Capability 管理。
- `/console/prepare`：`prepare-context` 调试。
- `*`：未知路由兜底页。

## 目录结构

```text
src/
  app/routes/router.tsx
  pages/console/ConsoleLayout.tsx
  pages/console/projects/ProjectsPage.tsx
  pages/console/scenarios/ScenariosPage.tsx
  pages/console/skills/SkillsPage.tsx
  pages/console/capabilities/CapabilitiesPage.tsx
  pages/console/prepare/PrepareContextPage.tsx

  shared/api/
    http.ts
    token.ts
    types.ts

  features/ai-config/
    api/
      projects.ts
      scenarios.ts
      skills.ts
      capabilities.ts
      relations.ts
      task.ts
    components/
      KeyValuePanel.tsx
      ResourcePageShell.tsx
      StatusBadge.tsx
      TagInput.tsx
    types.ts
```

## 请求封装

```mermaid
flowchart LR
  Source["来源: 页面调用业务 API"] --> FeatureApi["处理: features/ai-config/api"]
  FeatureApi --> Http["处理: shared/api/http.ts"]
  Http --> Env["状态: VITE_API_BASE_URL"]
  Http --> Token["状态: localStorage token"]
  Http --> Backend["结果: 后端 CommonResult"]
  Backend --> Normalize["处理: 解包 data 或抛 ApiError"]
  Normalize --> UI["结果: 页面状态更新"]
  Http --> Fallback["兜底: 401 清 token 并回 /login"]
```

使用 `unjs/ofetch` 创建统一请求实例：

- `baseURL` 来自 `import.meta.env.VITE_API_BASE_URL`。
- `onRequest` 从 `localStorage` 读取 token。
- 有 token 时写入 `Authorization: Bearer <token>`。
- `onResponseError` 统一标准化错误。
- `401` 时清理 token 并跳转 `/login`。

暴露简化方法：

- `apiGet<T>(url, query?)`
- `apiPost<T>(url, body?)`
- `apiPut<T>(url, body?)`
- `apiDelete<T>(url, query?)`

业务页面不得直接使用 `fetch` 或 `ofetch`，只能调用业务 API 文件中的方法。

## 类型边界

统一响应类型：

```ts
export type CommonResult<T> = {
  code: number
  data: T
  msg?: string
}

export type PageResult<T> = {
  list: T[]
  total: number
}

export type PageParam = {
  pageNo: number
  pageSize: number
}
```

业务类型按后端 VO 对齐：

- `AiProject`
- `AiScenario`
- `AiSkill`
- `AiCapability`
- `ProjectScenarioBindRequest`
- `ScenarioCapabilityBindRequest`
- `PrepareTaskContextRequest`
- `PreparedTaskContext`

类型定义要放在 `features/ai-config/types.ts`，避免页面组件直接拼接后端字段。

## 登录与会话

第一版不接真实认证服务。

登录页策略：

- 保留现有用户名、密码前端校验。
- 模拟登录成功后写入 `localStorage.ai_gateway_token = "dev-token"`。
- 登录成功跳转 `/console/projects`。
- 点击退出时清 token 并跳转 `/login`。
- 未登录访问 `/console/*` 时跳转 `/login`。

后续真实登录接入时，只替换登录函数和 token 写入数据来源，不改变管理台页面调用方式。

## 管理台布局

管理台使用传统左右结构：

- 左侧菜单固定在页面左侧。
- 菜单支持展开和收起。
- 收起状态只展示图标，仍保留可访问标签。
- 右侧内容区承载页面标题、工具条、表格、弹窗。

视觉要求：

- 使用 Geist 字体。
- 使用中性灰和深色主按钮。
- 圆角保持 8px 左右。
- 动效只用于菜单收起、弹窗和按钮反馈。
- 页面优先使用 `shadcn/ui` 组件，不手写复杂基础控件。
- 管理台样式优先使用 shadcn 语义变量，避免继续扩大登录页那种页面级硬编码色值。

## 资源管理页面

Project、Scenario、Skill、Capability 使用相同页面骨架：

- 顶部工具条：搜索、状态筛选、新建、刷新。
- 中间表格：核心字段、标签、状态、操作。
- 创建和编辑使用弹窗或抽屉。
- 启用和禁用通过 `update-status` 接口完成。
- 不提供删除入口。
- 标签和技术栈使用表单内标签输入，不做独立标签管理页。

Project 页面额外支持：

- 绑定 Scenario。
- 解绑 Scenario。

Scenario 页面额外支持：

- 绑定 Capability。
- 解绑 Capability。
- 绑定时支持 priority。

Skill 页面额外支持：

- `content` 多行编辑。
- `type`、`contentFormat` 使用固定选项。

Capability 页面额外支持：

- `type` 使用固定选项。
- `riskLevel` 使用固定选项。
- `SKILL` 和 `WORKFLOW_SKILL` 类型需要选择或填写 Skill 引用 ID。

## Prepare 调试页

`/console/prepare` 用于验证后端配置闭环。

输入：

- `projectKey`
- `task`
- `clientType`
- `explicitScenarioKey`

输出：

- Project 信息。
- Scenario 信息。
- Skills。
- Workflow。
- Available Capabilities。
- Blocked Capabilities。
- Instructions。

高风险能力进入阻断区展示，使用克制的风险提示，不做全屏错误。

## 状态与错误处理

```mermaid
flowchart LR
  Source["来源: 用户操作"] --> Loading["状态: loading"]
  Loading --> Success["结果: 刷新列表或展示详情"]
  Loading --> Error["兜底: 展示错误和重试入口"]
  Error --> Retry["处理: 用户点击重试"]
  Retry --> Loading
```

页面状态：

- 列表加载中：显示与表格形态一致的加载占位。
- 空列表：显示空状态和创建按钮。
- 请求失败：显示错误说明和重试按钮。
- 表单提交失败：在弹窗内显示错误，不关闭弹窗。
- 状态切换中：只禁用当前操作按钮。
- 401：统一清 token 并跳转登录页。

## 实现边界

第一版包含：

- 安装 `ofetch`。
- 新增 `.env.development`。
- 新增统一请求封装和类型。
- 登录模拟 token 和路由守卫。
- Console 左侧菜单布局。
- 四类配置对象的列表、创建、编辑、状态切换。
- 两类绑定关系弹窗。
- `prepare-context` 调试页。

第一版不包含：

- 真实登录认证。
- 用户、角色、权限管理。
- 删除对象。
- 独立标签管理页。
- 审计日志页面。
- Tool 真实调用页面。
- 复杂数据表格库。

## 验证方式

自动验证：

```bash
pnpm build
pnpm lint
```

后端可用时的 smoke test：

```text
/login -> 登录 -> /console/projects
创建 Project
创建 Scenario
创建 Skill
创建 Capability
绑定 Project-Scenario
绑定 Scenario-Capability
调用 Prepare 调试页
```

## 风险与取舍

- 真实 API 对接会暴露后端服务未启动、跨域和空数据问题，因此必须有明确错误状态。
- 不接真实登录可以降低范围，但 token 封装必须先做，避免后续每个 API 文件重复处理 headers。
- 不引入 TanStack Table 可以减少第一版复杂度，但表格能力只覆盖当前分页、搜索和操作需求。
- 登录页使用页面级 CSS，管理台应优先使用 shadcn 语义变量，避免样式体系继续分裂。
