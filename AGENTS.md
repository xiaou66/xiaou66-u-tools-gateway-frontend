# Frontend Agent Guidelines

## 最重要

- 始终使用简体中文回复；除非用户明确要求英文。
- 代码标识符、命令、日志、报错信息保持原始语言。
- commit message 必须使用中文。
- 不要把猜测当事实；涉及项目现状时先查看文件再下结论。
- 不要在源码中硬编码密钥、API Key 或凭证。

## 项目上下文

本目录是 Vite React 前端项目，技术栈为：

- Vite
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Oxlint
- pnpm

常用命令在 `frontend/` 下执行：

```bash
pnpm dev
pnpm build
pnpm lint
pnpm preview
```

当前没有测试框架。修改前端代码后，至少运行：

```bash
pnpm build
pnpm lint
```

## 目录职责

```text
src/
  app/
  pages/
    <route>/
      <RoutePage>.tsx
      components/
  features/
    <domain>/
      api/
      components/
      hooks/
      types.ts
      index.ts
  shared/
    api/
    assets/
    components/
      ui/
      common/
      layout/
    hooks/
    lib/
    styles/
```

### `app/`

负责应用级装配，例如根组件、Provider、路由定义和全局兜底。

规则：

- 可以组合 `pages` 和 `shared`。
- 不承载具体业务流程。
- 不放页面私有组件、业务 API 或业务类型。

### `pages/<route>/`

负责路由级页面入口和页面流程编排。

适合放：

- `XxxPage.tsx`
- 页面查询状态、弹窗状态、表单状态
- 数据加载、提交、状态切换、弹窗开关
- 当前页面专用轻量工具函数

规则：

- 页面入口应能直接看出“谁加载、谁提交、谁打开弹窗、失败如何展示”。
- 页面入口不应长期堆积大段表格、弹窗、字段组和复杂 JSX。
- 不要把页面业务流程完全藏进配置对象。

### `pages/<route>/components/`

存放页面私有组件。

适合放：

- 页面专用表格，例如 `CapabilityTable`
- 页面专用工具栏，例如 `CapabilityToolbar`
- 页面专用弹窗，例如 `ScenarioBindDialog`
- 页面专用字段区，例如 `SkillContentFields`

规则：

- 只要组件强绑定当前页面、当前路由或当前业务对象，并且没有第二个真实复用场景，就留在这里。
- 组件名称通常应体现具体页面或业务对象。
- 不因为“未来可能复用”提前上提。

### `features/<domain>/`

存放业务域能力。每个业务域围绕一个业务能力组织 API、组件、hooks 和类型。

规则：

- `features/<domain>/api/` 放业务域 API。
- `features/<domain>/components/` 放同一业务域多个页面复用的业务组件。
- `features/<domain>/types.ts` 放业务域类型。
- 可以依赖 `shared`。
- 不依赖 `pages`，避免业务域组件反向绑定页面。
- 不放无业务语义的基础 UI 原语。
- 不实现过重的通用 CRUD 页面框架。

### `shared/components/ui/`

专门存放 shadcn/ui 或等价基础 UI 原语。

适合放：

- `button.tsx`
- `dialog.tsx`
- `input.tsx`
- `label.tsx`
- `select.tsx`
- `table.tsx`
- `textarea.tsx`

规则：

- 主要由 shadcn/ui 生成或按 shadcn/ui 风格维护。
- 不引用 `app`、`pages` 或 `features`。
- 不出现项目业务命名，例如 `Project`、`Scenario`、`Capability`。
- 不放项目级组合组件，例如 `EmptyState`、`ErrorMessage`、`PageHeader`。

### `shared/components/common/`

存放全项目通用组合组件。它们不是 shadcn/ui 原语，但脱离具体业务域后仍成立。

适合放：

- `EmptyState`
- `ErrorMessage`
- `LoadingState`
- `PageHeader`
- `ConfirmAction`
- `SectionHeader`

规则：

- 不包含具体业务规则或接口数据结构。
- 不依赖 `features`。
- 应以组合能力为主，不重写基础 UI 原语。
- 至少有两个真实使用场景，或明显属于全项目基础体验，才进入该目录。

### `shared/components/layout/`

存放跨页面复用的布局骨架。数量少时可以不创建；当布局组件增多时再拆出。

适合放：

- `AppShell`
- `AuthLayout`
- `SidebarLayout`

规则：

- 只承载布局结构，不承载具体业务流程。
- 可以组合 `shared/components/ui` 和 `shared/components/common`。
- 不直接调用业务 API。

## 依赖方向

```text
app -> pages -> features -> shared
app -> shared
pages -> shared
features -> shared
```

硬性约束：

- `shared` 不依赖 `app`、`pages` 或 `features`。
- `shared/components/common` 和 `shared/components/layout` 可以依赖 `shared/components/ui`。
- `shared/components/ui` 不依赖 `shared/components/common` 或 `shared/components/layout`。

## 组件晋升规则

- 只服务一个页面：保留在 `pages/<route>/components/`。
- 被同一业务域多个页面真实复用：晋升到 `features/<domain>/components/`。
- 脱离业务域仍成立，且不是 shadcn/ui 原语：晋升到 `shared/components/common/`。
- 是跨页面布局骨架：放入 `shared/components/layout/`。
- 是 shadcn/ui 原语：放入 `shared/components/ui/`。

禁止：

- 不以“代码长得像”为唯一理由抽象。
- 不因“未来可能复用”提前上提。
- 不把表格列、弹窗字段、绑定关系等强业务差异塞进通用配置对象。
- 不抽完整配置化 CRUD 框架，除非用户明确要求并重新设计。

## 文件长度与拆分

- 页面入口文件不机械追求越短越好，但应保持编排职责清晰。
- 页面文件达到 300 到 400 行，并且同时包含工具栏、表格、弹窗和字段区时，优先拆页面私有组件。
- 拆分顺序建议：
  1. 表格组件
  2. 弹窗组件
  3. 工具栏组件
  4. 复杂字段区
  5. 多页面重复后再抽业务域组件

## 命名规范

- 页面组件：`XxxPage.tsx`
- 页面私有组件：使用具体业务对象命名，例如 `CapabilityTable.tsx`
- 业务域通用组件：使用业务域语言命名，例如 `ResourceStatusSelect.tsx`
- 项目通用组合组件：使用通用交互语义命名，例如 `EmptyState.tsx`
- shadcn/ui 原语：保持小写文件名，例如 `button.tsx`
- hooks：`useXxx.ts`
- 业务模块公开入口：`index.ts`

避免使用边界不清的名字，例如：

- `CommonDialog`
- `AdvancedTable`
- `BaseResourceManager`

## 注释规范

- 新增或修改的代码注释使用中文。
- 注释说明设计原因、边界条件、业务规则、异常兜底、兼容逻辑或调用注意事项。
- 不写复述代码字面行为的低价值注释。
- 核心文件顶部应有文件级注释，说明业务定位和适用场景。
- 字段、接口、类型、类、方法、函数上方应维护中文注释。

## 验证要求

修改源码后运行：

```bash
pnpm build
pnpm lint
```

验证重点：

- TypeScript 构建通过。
- Oxlint 无新增错误。
- 迁移后的导入路径可解析。
- 页面行为与迁移前一致。
- `shared/components/ui` 未混入项目业务组件。
- `shared/components/common` 未引用 `features`。

## 参考文档

- `../docs/superpowers/specs/2026-06-24-frontend-react-directory-structure-design.md`
- `../docs/superpowers/specs/2026-06-28-frontend-component-layering-design.md`
- `../docs/superpowers/plans/2026-06-28-frontend-component-layering.md`
