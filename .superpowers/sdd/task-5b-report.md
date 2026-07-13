# Task 5B 实施报告

## 实现内容

- 使用 shadcn Collapsible 重构控制台侧栏，按“运行、AI 配置、访问管理”固定顺序分组。
- 导航按 `useAuth().hasPermission` 和 `PERMISSIONS` 过滤；空分组隐藏，MCP Token 对完成改密的登录用户始终可见，当前路由所在分组保持展开并高亮。
- 补齐系统审计、用户、角色、权限目录四条受保护路由，并同步 `ACCESSIBLE_ROUTES` 声明顺序。
- 项目、场景、能力、MCP Server、Skill 现有写入口按独立权限码隐藏；无行级动作时移除“操作”列，MCP 工具查看等基础读操作保留，删除和回滚等危险操作无权限时完全隐藏。
- 上下文调试改用 `/admin/ai/context-debug/prepare`，请求体保持原契约。
- Dashboard 接入 `users: { enabled, total }`，主值显示启用用户数、补充显示 `总计 N`；仅 `system:user:read` 身份生成用户管理链接。
- 将原本超过函数指标的 Skill 与 MCP Server 页面拆分为职责明确的 hook 和渲染组件，不改变原有 API 流程。

## shadcn 流程

- 已运行 `pnpm dlx shadcn@latest info --json`，确认 Vite、Radix、Lucide、`@/shared/components/ui` 别名。
- 已运行 `pnpm dlx shadcn@latest docs collapsible`。
- 已确认组件缺失并运行 `pnpm dlx shadcn@latest add collapsible --dry-run`，预览只新增一个源码文件。
- 安装后读取并审查 `src/shared/components/ui/collapsible.tsx`，补齐中文文件级和函数注释；未覆盖其他组件，未引入错误别名或额外图标库。

## RED

### 导航、路由、上下文调试与 Dashboard

命令：

```bash
pnpm test --run src/pages/console/ConsoleLayout.test.tsx src/features/auth/permissions.test.ts src/app/routes/router.test.tsx src/features/ai-config/api/task.test.ts src/pages/console/dashboard/DashboardPage.test.tsx
```

结果：5 个文件共 26 项，15 通过、11 项按预期失败。

- 导航 3 项：基线没有分组、权限过滤或当前组展开。
- 路由声明 1 项：`ACCESSIBLE_ROUTES` 缺少 Task 5A 页面。
- 受保护路由 4 项：四个地址落入 404。
- context-debug 1 项：仍调用 `/app/ai/task/prepare-context`。
- Dashboard 2 项：没有用户指标及条件链接。

### AI 页面逐动作权限

命令：

```bash
pnpm test --run src/pages/console/AiActionPermissions.test.tsx
```

结果：1 个文件共 23 项，23 项按预期失败。项目、场景、能力、MCP Server 和 Skill 均未按单一权限过滤其他写入口；无写权限身份仍能看到危险操作。

## GREEN

- 第一批定向命令：5 个文件，26/26 通过。
- 逐动作权限命令：1 个文件，23/23 通过。
- Task 5A 合并回归命令：9 个文件，68/68 通过，包含用户、角色和系统审计现有权限测试。
- 最终全量命令：20 个文件，105/105 通过。

## 全量验证

命令：

```bash
pnpm test --run && pnpm lint && pnpm build
git diff --check
```

结果：

- Vitest：20 个测试文件、105 项测试全部通过。
- Oxlint：退出码 0；仅 `button.tsx`、`badge.tsx` 两条基线已有 `react(only-export-components)` warning。
- TypeScript 与 Vite build：退出码 0；仅基线已有的 `>500 kB` chunk warning。
- `git diff --check`：通过，无空白错误。

## 文件列表

### 新增

- `.superpowers/sdd/task-5b-report.md`
- `src/features/ai-config/api/task.test.ts`
- `src/pages/console/AiActionPermissions.test.tsx`
- `src/pages/console/ConsoleLayout.test.tsx`
- `src/shared/components/ui/collapsible.tsx`

### 修改

- `src/app/routes/router.tsx`
- `src/app/routes/router.test.tsx`
- `src/features/ai-config/api/task.ts`
- `src/features/ai-config/types.ts`
- `src/features/auth/permissions.ts`
- `src/features/auth/permissions.test.ts`
- `src/pages/console/ConsoleLayout.tsx`
- `src/pages/console/projects/ProjectsPage.tsx`
- `src/pages/console/projects/components/ProjectTable.tsx`
- `src/pages/console/scenarios/ScenariosPage.tsx`
- `src/pages/console/scenarios/components/ScenarioTable.tsx`
- `src/pages/console/capabilities/CapabilitiesPage.tsx`
- `src/pages/console/capabilities/components/CapabilityTable.tsx`
- `src/pages/console/mcp/McpServersPage.tsx`
- `src/pages/console/skills/SkillsPage.tsx`
- `src/pages/console/skills/components/InstalledSkillPanel.tsx`
- `src/pages/console/skills/components/SkillSourcePanel.tsx`
- `src/pages/console/dashboard/DashboardPage.tsx`
- `src/pages/console/dashboard/DashboardPage.test.tsx`
- `src/pages/console/dashboard/components/OverviewMetricGrid.tsx`

## 自审

- 函数指标：`McpServersPage` 133 个非空行，`SkillsPage` 81 个非空行，`useSkillUpdateActions` 73 个非空行；其余修改函数更短，均不超过 150 行。
- 文件指标：本次涉及的 TypeScript/TSX 文件均不超过 1000 行，最大为既有 `src/features/ai-config/types.ts` 的 823 行。
- 嵌套与复杂度：新增权限渲染使用提前返回或直接条件渲染，未增加超过 3 层嵌套；更新流程按集合、活动状态、动作职责拆分。
- 注释：新增文件、类型、字段、函数均使用中文注释；上下文调试注释已同步 RBAC 边界。
- 范围：未修改后端，未增加租户、组织、部门、权限缓存、fallback 或旧接口兼容路径。
- Skill 草稿发布：基线页面没有草稿编辑器或发布按钮，本任务未新增不可执行控件；`ai:skill:publish` 仍保持独立权限码，后续新增真实发布入口时必须单独使用。
- 已修复自审问题：拆分原本超过 150 行的 `SkillsPage` 和 `McpServersPage`；修复拆分后缓存 diff 的显式可空类型。

## Approved 后 Minor 收口

### 实现

- 在 `permissions.ts` 新增不含 React 或 Lucide 依赖的 `CONSOLE_PAGES` 轻量页面描述符，统一声明 `key`、`segment`、`path` 与 `permission`。
- `path` 由 `/console` 与 `segment` 生成，`ACCESSIBLE_ROUTES` 从描述符投影，避免分别维护同一数据。
- `ConsoleLayout` 只按页面 key 附加分组、中文标签和 Lucide 图标；权限过滤与链接地址读取共享描述符。
- `router.tsx` 只按页面 key 附加页面元素；子路由 segment、顺序和 `PermissionRoute` 权限读取共享描述符。
- Collapsible 分组按钮补充 `group` 宿主；分组图标使用 `data-icon="inline-start"`，ChevronDown 使用 `data-icon="inline-end"`，展开旋转选择器可正确匹配。

### RED

命令：

```bash
pnpm test --run src/pages/console/ConsoleLayout.test.tsx src/features/auth/permissions.test.ts src/app/routes/router.test.tsx
```

结果：3 个文件共 22 项，19 通过、3 项按预期失败。

- 权限声明缺少共享 `CONSOLE_PAGES` 描述符。
- router 没有共享描述符可用于校验子路由 segment。
- 分组触发按钮缺少 `group` 宿主和两个 `data-icon` 属性。

### GREEN 与全量验证

- 定向测试：3 个文件，22/22 通过。
- `pnpm test --run`：20 个文件，108/108 通过。
- `pnpm lint`：退出码 0；仍仅 `button.tsx`、`badge.tsx` 两条基线已有 Fast Refresh warning。
- `pnpm build`：退出码 0；仍仅基线已有的 `>500 kB` chunk warning。
- `git diff --check`：通过。

### Minor 自审

- 共享描述符只统一页面路由与读权限数据，没有引入路由框架、页面组件或图标依赖。
- 导航标签和图标仍留在 `ConsoleLayout`，router 页面元素仍留在 `router.tsx`，没有形成跨层大抽象。
- 新增函数和修改函数均低于 150 行；修改文件均低于 1000 行。
