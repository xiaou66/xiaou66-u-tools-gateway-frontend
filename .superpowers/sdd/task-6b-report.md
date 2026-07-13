# Task 6B 实施报告

## 实现范围

- 新增认证与 RBAC 集成验收测试，使用 Vitest、React Testing Library 和 React Router 内存路由。
- 真实经过 `shared/api/http.ts`、`shared/api/token.ts`、认证 API、`AuthProvider`、`useAuth`、登录页、改密页、路由守卫、独立 403 页面、`ConsoleLayout` 导航和默认落点。
- 仅将业务 route-level 页面正文替换为可识别轻量组件；项目轻量正文仍通过真实统一 HTTP 发出受保护业务请求。
- 用中文开发与联调 README 替换 Vite 模板内容。
- 未修改生产源码、后端、认证协议或权限声明；未增加浏览器 E2E 框架、多租户、MFA、Cookie、权限缓存、旧 Token 兼容或降级路径。

## Fetch 协议桩与敏感边界

- 协议桩按请求顺序、HTTP method 和 URL 精确匹配，未知请求立即抛出包含 `method + URL` 的错误；收尾校验还会报告未匹配或缺少的请求。
- 后端响应使用真实 HTTP 200 + `CommonResult` JSON 形态，业务 401/403 由统一 HTTP 层解包处理。
- 协议记录只保存 `method` 和 URL，不保存 Header、Body、密码或 Token。
- 密码请求体与 `token` Header 只在单次响应处理器内做相等性判断，失败消息只报告 method + URL，不回显实际值或期望值。
- Token 持久化断言转换为布尔结果，避免断言失败输出 Token。
- `afterEach` 使用 `finally` 清理协议队列和全局 Fetch 桩，协议失败不会污染后续测试。

## 集成请求序列

### 匿名深链、首次改密与最新权限落点

```text
POST /admin/system/auth/login
PUT  /admin/system/auth/change-password
GET  /admin/system/auth/me
```

- 匿名访问 `/console/projects` 进入真实登录页。
- 登录请求验证匿名 Header 和真实 `{ username, password }` 请求体，服务端 Token 经 Token 模块持久化。
- `mustChangePassword=true` 后进入真实改密页；改密请求验证 Token Header 和真实 `{ currentPassword, newPassword }` 请求体。
- 改密后必须读取 `/me`；测试令最新权限同时包含项目和场景，最终按 `CONSOLE_PAGES/ACCESSIBLE_ROUTES` 顺序进入项目页。

### 无角色用户基础落点

```text
POST /admin/system/auth/login
```

- 登录身份的 `roles=[]`、`permissions=[]`，最终进入所有登录用户可访问的 MCP Token 页面。
- 控制台只保留对应的访问管理分组和 MCP Token 入口。

### 业务 403 与权限撤销

```text
GET /admin/system/auth/me
GET /admin/ai/projects/page  -> HTTP 200 + code=403
GET /admin/system/auth/me
```

- 403 保留当前 Token，并由真实统一 HTTP 事件触发 `AuthProvider` 重读身份。
- 新身份撤销项目权限、保留能力权限后，项目导航立即移除，当前项目路由立即变为真实 403 页面。
- 最近页面已被撤权时，返回按钮进入新的第一个可访问页面“能力”，不形成 403 循环。

### 403 返回仍有效上一页

```text
GET /admin/system/auth/me
```

- 从有权项目页进入无权能力深链后展示真实 403 页面。
- 返回按钮优先回到权限仍有效的最近项目页。

### 窗口 focus 权限刷新

```text
GET /admin/system/auth/me
GET /admin/system/auth/me  # window focus
```

- 窗口重新获得焦点后读取最新身份。
- 项目权限撤销、运行概览权限新增后，导航与当前路由立即同步。

### 业务 401 清理会话

```text
GET /admin/system/auth/me
GET /admin/ai/projects/page  -> HTTP 200 + code=401
```

- 401 清除当前 Token 和 `AuthProvider` 身份，进入真实登录页。
- 原控制台导航完全移除，最近有权页面不会残留。
- 既有 `shared/api/http.test.ts` 延迟 401 竞态测试继续保留，并随全量测试通过，旧请求不会清理后来建立的新 Token。

## 首次运行与 RED-GREEN 事实

新增集成测试后的首次定向命令：

```bash
pnpm test --run src/app/routes/auth-rbac.integration.test.tsx
```

结果：1 个测试文件、6/6 测试首次直接通过，0 失败。没有测试装配问题，也没有暴露生产行为缺口，因此本任务未制造 RED，未修改生产源码。

测试清理自审后再次运行同一命令：1 个测试文件、6/6 通过。

## README 覆盖范围

- 技术栈与 `app/pages/features/shared` 目录职责。
- `VITE_API_BASE_URL` 的 `.env.local` 配置方式及浏览器环境变量安全边界。
- 真实登录、首次改密、`token` Header，以及由后端控制的 12 小时最长会话和 30 分钟无操作失效。
- HTTP 200 + `CommonResult.code=401/403` 的不同处理。
- `AuthProvider`、统一 HTTP、`CONSOLE_PAGES`、`ACCESSIBLE_ROUTES`、路由守卫、403 页面、返回策略和三级可折叠导航的职责。
- 逐动作权限与导航过滤仅改善体验，服务端是唯一安全边界。
- 所有用户可管理自有 MCP Token；禁用用户后旧控制台 Token 和 MCP Token 均不可恢复。
- 本地开发、测试、lint、build、preview 命令，以及 Vitest + RTL 测试技术。
- 中文用户文案与英文代码标识、权限码的边界。

## 全量验证

### 定向测试

```bash
pnpm test --run src/app/routes/auth-rbac.integration.test.tsx
```

结果：1 个测试文件、6/6 通过。

### 全量测试

```bash
perl -e 'alarm shift; exec @ARGV' 60 pnpm test --run
```

结果：21 个测试文件、114/114 通过，退出码 0；命令使用系统自带 Perl 为测试设置 60 秒硬超时。

### 静态检查

```bash
pnpm lint
```

结果：退出码 0；仅有 brief 允许且基线已存在的 `badge.tsx`、`button.tsx` 两条 `react(only-export-components)` Fast Refresh warning，没有新增 warning。

### 构建

```bash
pnpm build
```

结果：TypeScript 与 Vite 构建成功，退出码 0；仅有 brief 允许且基线已存在的 `>500 kB` chunk warning。

### 空白检查

```bash
git diff --check
```

结果：通过，无空白错误。

## 文件列表

### 新增

- `.superpowers/sdd/task-6b-report.md`
- `src/app/routes/auth-rbac.integration.test.tsx`

### 修改

- `README.md`

## 自审

- 集成测试 412 行，README 91 行，均低于 1000 行；最长新增函数低于 50 行，低于 150 行限制。
- 新增函数嵌套不超过 3 层；协议桩使用 guard clause 处理未知请求，未增加静默 fallback。
- 新增测试文件、类型、字段和函数均有中文注释；README 使用中文并对首次出现的 RTL、RBAC 作通俗说明。
- 测试失败信息只包含 method + URL 或非敏感页面断言；没有快照、调试日志、密码或 Token 输出。
- 测试没有 mock `useAuth`、`AuthProvider`、认证 API、统一 HTTP 或 Token 模块，也没有直接设置 `AuthContext`。

## Concerns

- 无阻断 concern。
- 本测试按任务边界使用 jsdom、内存路由和协议桩，不替代真实后端联调或浏览器 E2E；它锁定的是前端认证栈与后端协议之间的可观察集成行为。

## Important 审查修复

### 修复范围

- 扩展业务 401 集成用例：旧项目用户退出后，通过真实登录页建立只有能力读权限的新用户会话，再访问旧项目路径、展示真实 403，并通过返回按钮进入能力页。
- 为 Fetch 协议桩增加非法 JSON Body 脱敏回归，确保 `JSON.parse` 异常不再把请求体带入测试失败信息。
- 仅修改集成测试及其协议桩，没有修改生产源码。

### 401 会话隔离请求序列

```text
GET  /admin/system/auth/me
GET  /admin/ai/projects/page  -> HTTP 200 + code=401
POST /admin/system/auth/login
```

- 第一次 `/me` 使用旧 Token，恢复只有项目读权限的旧用户，项目页经真实权限守卫后成为最近有权页面。
- 项目业务请求返回 401 后，统一 HTTP 清除旧 Token，`AuthProvider` 清除身份、导航和最近有权页面并进入真实登录页。
- 第二次登录请求由协议桩验证不含旧 Token；服务端响应使用不同用户、不同 Token，且只有 `ai:capability:read`。
- 新用户先进入能力页，再通过轻量业务正文链接访问无权的旧项目路径。真实路由守卫展示 403，返回按钮进入能力页而不是旧项目页。
- 协议桩仍按请求顺序、method 和 URL 精确匹配，未知或缺少请求均显式失败。

### 非法 JSON RED

先加入测试工具回归用例，使用短敏感哨兵作为非法 JSON Body；断言使用布尔结果，不在快照、日志或失败 diff 中输出哨兵值。

命令：

```bash
pnpm test --run src/app/routes/auth-rbac.integration.test.tsx
```

结果：7 项中 6 通过、1 项按预期失败。401 扩展链在现有生产实现上首次直接通过；非法 JSON 用例失败，因为原 `readJson` 直接透传 `JSON.parse` 的异常，错误消息包含敏感哨兵。失败输出只显示布尔差异，没有显示哨兵值。

### 非法 JSON GREEN

- 新增 `parseJsonBody`，只接受字符串 Body；非字符串 Body 显式失败，不返回默认值或尝试降级解析。
- 捕获 `JSON.parse` 异常并改为固定错误：`JSON 请求体解析失败：<method> <URL>`。
- 错误不包含原始 Body、密码、Token、底层异常消息或其他请求内容。

同一定向命令结果：1 个测试文件、7/7 通过。

### 最新全量验证

```bash
perl -e 'alarm shift; exec @ARGV' 60 pnpm test --run
pnpm lint
pnpm build
git diff --check
```

- Vitest：21 个测试文件、115/115 通过，60 秒硬超时未触发。
- Oxlint：退出码 0；仍只有 `badge.tsx`、`button.tsx` 两条既有 Fast Refresh warning，没有新增 warning。
- TypeScript 与 Vite build：退出码 0；单独运行构建，仅有既有 `>500 kB` chunk warning。
- `git diff --check`：通过，无空白错误。

### 最新自审

- 集成测试 493 行，仍低于 1000 行；最长新增函数低于 50 行，所有函数低于 150 行。
- 新增函数最多 3 个位置参数；登录协议步骤继续使用具名配置对象，避免增加参数顺序耦合。
- `parseJsonBody` 使用显式失败和固定脱敏错误，没有 fallback、默认返回或静默容错。
- 401 用例真实经过统一 HTTP、Token、`AuthProvider`、认证 API、真实登录页、守卫、403 页面和返回策略；只 mock 业务正文。
- 测试记录仍只保存 method 与 URL；密码、Token、非法 Body 和敏感哨兵不进入记录、快照、日志或错误消息。

## 剩余 Important：直接观察 401 路径清理

### 观察边界

- 在测试根装配中新增 `AuthPathObserver`，始终挂载于真实 `AuthProvider` 内、`RouterProvider` 和路由守卫外。
- 观察者调用真实 `useAuth`，只通过 `output` 渲染 `lastAccessiblePath` 的安全路径或“无”；不读取、不渲染 Token、用户、角色、权限或其他身份字段。
- 旧用户进入项目页并通过守卫后，401 用例先直接断言观察值为 `/console/projects`，证明前置状态真实存在。
- 业务 401 到达真实登录页后、输入任何新登录信息之前，直接断言观察值为“无”，因此后续 `login()` 自身的清理不能掩盖 401 handler 行为。
- 不 mock `useAuth`、`AuthProvider` 或认证上下文，也不直接设置 Context。

### Mutation RED

为证明新增断言能够捕获回归，临时删除 `AuthProvider` 的 401 `handleUnauthorized` 中：

```ts
setLastAccessiblePath(null)
```

只运行 401 用例：

```bash
pnpm test --run src/app/routes/auth-rbac.integration.test.tsx \
  -t "业务 401 清理会话并让重新登录用户按自身权限处理旧路径"
```

结果：1 项失败、6 项跳过。主失败精确命中观察断言：期望“无”，实际仍为 `/console/projects`。测试在重新登录前终止，因此协议收尾同时报告后续 `POST /admin/system/auth/login` 未消费；这是主断言停止执行产生的派生失败，不是请求装配错误。

mutation 结束后立即恢复生产行，并运行：

```bash
git diff --exit-code -- src/features/auth/AuthProvider.tsx
```

结果：退出码 0，生产文件与提交基线完全一致，本次提交不包含生产改动。

### Mutation GREEN 与最终验证

- 恢复生产代码后只运行 401 用例：1/1 通过，其余 6 项跳过。
- 完整定向集成测试：1 个文件、7/7 通过。
- 60 秒硬超时全量测试：21 个文件、115/115 通过。
- Oxlint：退出码 0；仅有 `badge.tsx`、`button.tsx` 两条既有 Fast Refresh warning。
- TypeScript 与 Vite build：退出码 0；仅有既有 `>500 kB` chunk warning。
- `git diff --check`：通过，无空白错误。

### 最终自审

- 集成测试 503 行，低于 1000 行；`AuthPathObserver` 只有 4 行，所有函数继续低于 150 行。
- 观察者位于路由树外，不会随 401 导航卸载，因此可以在重新登录前持续观察同一个真实 Provider 状态。
- 观察者只输出固定“无”或由真实守卫记录的控制台路径，没有新增敏感字段、日志、快照或失败信息泄露面。
- mutation 只用于验证测试灵敏度，生产文件已原样恢复且未暂存。
