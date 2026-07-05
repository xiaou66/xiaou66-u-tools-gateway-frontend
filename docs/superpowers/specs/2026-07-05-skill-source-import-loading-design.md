# Skill Source 导入加载态设计

## 目标

为 Skill Source 导入按钮补充明确的加载中反馈，并沉淀 React 版通用 loading Hook。用户点击导入后，应立即看到按钮禁用、旋转图标和“导入中”文案，导入成功或失败后自动恢复空闲状态。

本次只接入 Skill Source 导入提交流程，不迁移其他页面已有的保存、检查、准备上下文等 loading 逻辑。

## 背景

当前 `SkillsPage` 使用 `sourceSubmitting` 手写提交状态，`SkillSourceImportDialog` 只把按钮文案从“导入”切换成“导入中”，没有旋转图标，也没有形成可复用工具。参考实现来自 Vue 项目的 `useLoading.ts`，其核心思路是包装异步函数，并在执行前后自动维护 loading 状态。

React 版实现需要适配 Hook 模型，避免调用方反复写 `setLoading(true)`、`try/finally` 和重复提交保护。

## 流程图

```mermaid
flowchart LR
  A["来源：用户点击导入按钮"] --> B["处理：useSingleLoading 包装提交函数"]
  B --> C["状态：单次提交 loading=true"]
  C --> D["结果：导入按钮禁用并显示 Loader2"]
  B --> E["处理：调用 importGithubSkillSource"]
  E --> F{"结果：接口成功？"}
  F -->|是| G["结果：关闭弹窗、刷新来源列表、提示成功"]
  F -->|否| H["结果：保留弹窗、toast 提示失败"]
  G --> I["状态：finally 恢复 loading=false"]
  H --> I
```

## 变更流转图

```mermaid
flowchart TD
  A["来源：提交函数开始"] --> B["处理：setLoading(true)"]
  B --> C["状态：sourceSubmitting=true"]
  C --> D["结果：取消按钮和导入按钮 disabled"]
  C --> E["结果：导入按钮展示旋转图标"]
  D --> F["处理：业务提交完成或抛错"]
  E --> F
  F --> G["处理：Hook finally 清理状态"]
  G --> H["状态：sourceSubmitting=false"]
  H --> I["结果：按钮恢复可点击"]
```

## 方案

### 通用 Hook

新增 `src/shared/hooks/useLoading.ts`，提供两个 Hook：

- `useSingleLoading`：用于单个异步动作，例如提交表单、保存配置。
- `useMultiLoading`：用于列表行级动作，例如按 `sourceId` 判断某一行是否正在检查或应用更新。

Hook 统一使用 `await Promise.resolve(fn(...args))` 执行目标函数，兼容同步函数和异步函数。错误不在 Hook 内吞掉，由调用方保持现有 `try/catch`、`toast` 和业务状态处理。

`useSingleLoading` 在 loading 期间阻止重复执行，避免导入按钮被快速点击时产生双提交。

### Skill Source 导入接入

`SkillsPage` 不再直接维护 `sourceSubmitting` 的 setter。页面保留原有 `submitSourceForm` 业务函数，使用 `useSingleLoading(submitSourceForm)` 生成：

- `submitSourceFormWithLoading`
- `sourceSubmitting`

弹窗继续通过 props 接收 `submitting` 和 `onSubmit`，以保持 `SkillSourceImportDialog` 只负责展示和事件转发，不直接理解 API 提交细节。

### 按钮展示

`SkillSourceImportDialog` 在 `submitting=true` 时：

- 禁用“取消”按钮，避免导入过程被关闭后用户误判状态。
- 禁用“导入”按钮，防止重复提交。
- 在“导入中”前显示 `Loader2`，使用 `animate-spin`。

## 边界与失败处理

- 接口成功后沿用现有逻辑：关闭弹窗、切换到来源视图、提示成功、刷新来源列表。
- 接口失败后沿用现有逻辑：弹窗保持打开，展示错误 toast，表单内容不丢失。
- Hook 的 `finally` 必须保证成功、失败、同步异常都恢复 loading。
- 本次不统一改造“检查更新”“应用更新”“准备上下文”等既有 loading 代码，避免扩大回归面。

## 文件影响

- `src/shared/hooks/useLoading.ts`：新增通用 loading Hook。
- `src/pages/console/skills/SkillsPage.tsx`：使用 `useSingleLoading` 管理导入提交态。
- `src/pages/console/skills/components/SkillSourceImportDialog.tsx`：补充按钮旋转图标。

## 验证

在 `frontend/` 下运行：

```bash
pnpm build
pnpm lint
```

人工验证导入弹窗：

1. 打开 Skill Source 导入弹窗。
2. 点击“导入”。
3. 确认按钮立即显示旋转图标和“导入中”，并且“取消”“导入”均不可点击。
4. 成功后弹窗关闭并刷新列表。
5. 失败后弹窗保留，按钮恢复，错误提示正常展示。

