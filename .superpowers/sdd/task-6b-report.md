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
