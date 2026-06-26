# React + TypeScript + Vite

本项目基于 Vite、React、TypeScript、Tailwind CSS 和 shadcn/ui。页面修改入口从 `src/pages/home/HomePage.tsx` 开始。

## 项目结构

源码采用适合中型 React 应用的 `app + pages + features + shared` 结构：

```text
src/
  app/                  # 应用装配、根组件、Provider 与路由入口
    routes/             # React Router 路由表
  pages/                # 页面入口，例如 pages/home/HomePage.tsx
  features/             # 业务模块，内部可包含 api/components/hooks/types
  shared/
    assets/             # 跨页面复用的静态资源
    components/ui/      # shadcn/ui 生成组件
    hooks/              # 跨业务复用的 React hooks
    lib/                # 跨业务复用的工具函数
    styles/             # 全局样式、Tailwind 与 shadcn 主题入口
  main.tsx              # 浏览器入口
```

业务相关代码优先放在 `features/`。只有当代码被多个业务模块复用，并且不依赖具体业务语义时，才移动到 `shared/`。

## 路由说明

项目使用 `react-router` 管理浏览器路由：

- `src/app/routes/router.tsx`：集中定义路由表。
- `/`：渲染 `src/pages/home/HomePage.tsx`。
- `*`：渲染 `src/pages/not-found/NotFoundPage.tsx`，作为未知地址兜底。

新增页面时，先在 `src/pages/` 下创建页面组件，再到 `src/app/routes/router.tsx` 注册路由。

## 开发命令

以下命令需要在 `frontend/` 目录执行：

```bash
pnpm dev      # 启动 Vite 开发服务器
pnpm build    # 执行 TypeScript 构建与 Vite 生产构建
pnpm lint     # 执行 Oxlint 检查
pnpm preview  # 本地预览生产构建产物
```

当前 Vite React 官方插件包括：

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) 使用 [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) 使用 [SWC](https://swc.rs/)

## React Compiler

当前模板已启用 React Compiler。更多信息见 [React Compiler 文档](https://react.dev/learn/react-compiler)。

注意：React Compiler 会影响 Vite 开发和构建性能。

## 扩展 Oxlint 配置

如果项目进入生产应用阶段，建议安装 `oxlint-tsgolint` 并修改 `.oxlintrc.json`，启用类型感知规则：

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

完整规则列表见 [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules)。
