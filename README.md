# AI Gateway 控制台前端

本项目是 AI Gateway 的管理控制台，使用 Vite、React、TypeScript、Tailwind CSS 和 shadcn/ui 构建。前端负责登录与权限体验、AI 配置和访问管理界面；身份、会话有效性和所有业务授权最终都由后端判定。

## 技术栈与目录

- Vite：开发服务器与生产构建。
- React + TypeScript：页面、状态和类型约束。
- React Router：登录、强制改密、控制台和权限路由。
- shadcn/ui + Tailwind CSS：基础组件与样式系统。
- Vitest + React Testing Library（RTL，面向用户行为的 React 组件测试工具）：单元、页面和认证集成测试。
- Oxlint：静态检查。

```text
src/
  app/       # 根组件、Provider 装配和路由声明
  pages/     # 路由级页面与页面私有组件
  features/  # 认证、AI 配置、访问管理等业务能力及 API
  shared/    # 统一 HTTP、Token、通用组件、工具和全局样式
```

业务专属代码保留在 `features/` 或对应 `pages/` 中；只有真正跨业务且不依赖业务语义的能力才进入 `shared/`。

## 本地配置

在项目根目录创建不提交到版本库的 `.env.local`：

```dotenv
VITE_API_BASE_URL=https://your-api-host.example
```

`VITE_API_BASE_URL` 是后端 API 根地址，不包含具体 `/admin` 或 `/app` 端点。Vite 的 `VITE_*` 变量会进入浏览器构建产物，因此这里只能配置公开地址，不能放密码、Token、API Key 或其他凭据。未配置时请求使用当前站点同源地址。

## 认证与会话

登录使用真实用户名和密码。后端返回的控制台 Token 由统一 Token 模块保存，后续请求通过 `token` Header 携带。首次登录或管理员重置密码后，后端会返回 `mustChangePassword=true`，此时所有业务深链和未知地址都会被限制到修改密码页。

改密成功不代表前端可以自行解除限制。`AuthProvider` 会再次请求 `/admin/system/auth/me`，以服务端返回的新身份和权限决定最终落点。控制台 Token 最长 12 小时、连续 30 分钟无操作失效；这两个会话边界均由后端控制，前端不延长、不缓存或猜测有效期。

```mermaid
flowchart LR
  S["来源：登录凭据或浏览器 Token"] --> H["处理：统一 HTTP 添加 token Header"]
  H --> B["处理：后端认证并返回 CommonResult"]
  B -->|"code=0"| A["状态：AuthProvider 保存身份与实时权限"]
  A --> G["结果：守卫决定登录、改密、业务页或 403"]
  B -->|"code=401"| X["状态：清除 Token、身份和上一有权页面"]
  X --> L["结果：进入登录页"]
  B -->|"code=403"| R["状态：保留 Token，并重新请求 /admin/system/auth/me"]
  R --> A
  W["来源：窗口重新获得焦点"] --> R
```

后端统一响应使用 `CommonResult`。即使物理 HTTP 状态是 `200`，仍必须处理业务码：

- `code=401`：当前会话失效，清除 Token 和内存身份并进入登录页。
- `code=403`：当前操作无权执行，保留会话并触发 `/admin/system/auth/me` 刷新权限。
- 其他非零业务码：作为明确的业务错误交给页面处理，不静默降级。

网络错误或身份恢复失败会显示明确错误，不会自动当作匿名用户或使用旧权限继续访问。

## 权限与路由职责

- `src/shared/api/http.ts`：统一配置 API 根地址、注入 Token、解包 `CommonResult`，并发布 401/403 认证事件。
- `src/features/auth/AuthProvider.tsx`：维护身份、实时权限、Token 生命周期和最近一次有权页面；登录、改密、窗口 focus 与 403 后均从服务端同步状态。
- `src/features/auth/permissions.ts`：通过 `CONSOLE_PAGES` 集中声明页面顺序、路径与读权限；`ACCESSIBLE_ROUTES` 为默认落点和 403 返回策略提供同一事实源。
- `src/app/routes/guards.tsx`：按认证状态、强制改密和页面权限保护路由。强制改密优先于业务权限。
- `src/pages/forbidden/ForbiddenPage.tsx`：展示独立 403 页面；返回时优先选择权限仍有效的上一页，否则进入新的第一个可访问页面，避免 403 循环。
- `src/pages/console/ConsoleLayout.tsx`：按实时权限展示“运行、AI 配置、访问管理”三级可折叠导航，并及时移除已撤销入口。

导航过滤和页面内逐动作权限只用于减少无效操作、改善用户体验，不是安全控制。前端代码和浏览器状态都可被绕过，服务端必须对每个 API 请求独立完成身份与权限校验，服务端是唯一安全边界。

所有已完成改密的登录用户都能管理自己的 MCP Token，不要求角色权限；管理其他用户的 MCP Token 仍需对应权限。用户被禁用后，已签发的控制台 Token 和 MCP Token 都不可继续使用，重新启用用户也不会恢复旧 Token。

## 开发与验证

以下命令均在项目根目录执行：

```bash
pnpm dev              # 启动 Vite 开发服务器
pnpm test --run       # 运行全部 Vitest 测试
pnpm test             # 进入 Vitest 监听模式
pnpm lint             # 运行 Oxlint
pnpm build            # TypeScript 检查并生成生产构建
pnpm preview          # 本地预览生产构建产物
```

提交前至少运行 `pnpm test --run`、`pnpm lint` 和 `pnpm build`。认证与 RBAC（基于角色的访问控制）集成测试使用内存路由和严格 Fetch 协议桩，真实经过统一 HTTP、Token、`AuthProvider`、认证 API、登录与改密页面、路由守卫、403 页面和权限导航。

## 文案与协议约定

面向用户的项目、场景、能力、状态和错误提示使用中文。代码标识符、API 字段、权限码和协议值保持英文，例如 `mustChangePassword`、`ai:project:read`，避免前后端协议因翻译产生不一致。
