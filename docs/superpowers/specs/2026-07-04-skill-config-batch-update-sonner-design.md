# 技能配置批量检查更新与 Sonner 提示设计

## 背景

技能配置页当前在 `Skill Sources` 列表的每一行提供“检查更新”按钮。用户需要逐个来源触发检查，失败和成功提示以页面内 `Alert` 形式嵌入内容区域。这个交互有两个问题：

- 更新检查属于来源列表的全局动作，应放到视图切换区域旁边统一触发。
- 操作失败是短生命周期反馈，不应占据页面结构；技能配置页应使用 Sonner toast 承载操作结果。

本设计只调整前端交互和提示方式，不新增后端批量接口。后端现有单源接口 `POST /admin/ai/skill-sources/check-update?sourceId=...` 和 `POST /admin/ai/skill-sources/apply-update` 保持不变。

## 术语说明

| 术语 | 说明 |
| --- | --- |
| Sonner | shadcn 提供的 toast 组件，用于显示短生命周期的成功、失败和状态提示。 |
| Skill Source | 外部 Skill 来源，例如 GitHub 仓库。 |
| Skill Entry | 一个来源内的单个 Skill 条目。 |
| Diff | 检查更新后返回的变更摘要，包含目标 commit 和可应用 Entry。 |
| InstalledSkill | 已安装并可下发给运行态的 Skill。 |

## 目标

1. 在 `Skill Sources` 视图的 Tab 旁边提供统一“检查更新”按钮。
2. 点击统一按钮后，当前列表里的所有 Skill Source 开始检查更新。
3. 行内状态清晰表达 `正在检查`、`有更新`、`最新`、`检查失败` 和 `应用中`。
4. 点击“有更新”后直接应用该来源所有可应用 Entry，不再先打开 Diff 抽屉。
5. 技能配置页的错误和成功提示改为 Sonner toast，不再在页面内容区嵌入错误块。
6. 在文档中明确约束：技能配置类操作反馈优先使用 Sonner，避免 AI 后续继续写页面内错误条。

## 非目标

- 不新增后端批量检查接口。
- 不引入后台任务、轮询或 WebSocket。
- 不重新设计 Skill Source Diff 抽屉；本次交互不再依赖它作为主路径。
- 不调整其它配置页的提示方式，除非后续另开需求统一迁移。

## 当前流程

```mermaid
flowchart LR
  A["来源: 单行 Skill Source"] --> B["处理: 点击检查更新"]
  B --> C["状态: 后端记录 latestCommitSha / scanStatus"]
  C --> D["结果: 打开 Diff 抽屉"]
  D --> E["处理: 点击应用全部 Entry"]
  E --> F["状态: InstalledSkill snapshot 切换"]
  F --> G["结果: 页面内 Alert 提示"]
  B -.失败.-> H["结果: 页面内错误 Alert"]
```

现有流程把“发现更新”和“应用更新”拆成两次显式操作，并把错误状态放进页面布局。用户期望的是批量发现、行内呈现、单击更新。

## 目标流程

```mermaid
flowchart LR
  A["来源: 顶部检查更新按钮"] --> B["处理: 前端遍历 sources"]
  B --> C["状态: sourceId -> checking"]
  C --> D["处理: 调用现有单源 check-update"]
  D --> E{"结果: 是否有更新"}
  E -- "有" --> F["状态: updateAvailable + 缓存 diff"]
  E -- "无" --> G["状态: current"]
  E -- "失败" --> H["状态: failed"]
  F --> I["结果: 行内显示 有更新"]
  G --> J["结果: 行内显示 最新"]
  H --> K["结果: Sonner error"]
  I --> L["处理: 点击 有更新"]
  L --> M["状态: applying"]
  M --> N["处理: apply-update 应用全部可应用 Entry"]
  N --> O["结果: 刷新列表并 Sonner success"]
  N -.失败.-> P["结果: Sonner error，保留可重试状态"]
```

## 组件职责

### `SkillsPage`

页面层继续负责数据加载、远端调用和跨面板状态编排。新增以下状态：

- `checkingSourceIds: Set<number>`：记录正在检查的来源。
- `applyingSourceIds: Set<number>`：记录正在应用更新的来源。
- `sourceDiffs: Record<number, SkillSourceDiff>`：缓存每个来源最近一次检查得到的 diff。
- `sourceUpdateStates: Record<number, SkillSourceInlineState>`：覆盖后端状态，表达当前前端操作态。

`SkillSourceInlineState` 建议为：

```ts
type SkillSourceInlineState = 'idle' | 'checking' | 'current' | 'updateAvailable' | 'failed' | 'applying'
```

页面层提供两个新回调：

- `checkAllSources()`：批量检查当前 `sources`。
- `applySourceUpdate(source)`：读取缓存 diff，直接应用所有可应用 Entry。

### `SkillSourcePanel`

面板只展示状态和转发用户意图，不直接调用 API。调整点：

- 删除每行“检查更新”按钮。
- 状态列展示可交互状态徽标。
- `有更新` 状态可点击，并调用 `onApplyUpdate(source)`。
- `正在检查`、`应用中` 禁用点击。
- 保留“查看条目”按钮。

### `App`

根组件挂载 shadcn Sonner 的 `<Toaster />`。这样页面无需在局部维护 toast 容器，后续其它页面也能复用。

## 批量检查策略

本次使用前端编排现有单源接口。默认用 `Promise.allSettled` 并发检查当前列表里的所有来源。

选择并发而不是新增后端批量接口的原因：

- 后端当前没有批量检查接口，新增接口会扩大控制器、服务和测试范围。
- 用户请求聚焦交互位置与提示方式，不要求后端任务化。
- Source 数量在配置页场景下通常可控；如果后续来源数量增长，再引入限流或后端任务接口。

边界处理：

- `sources.length === 0` 时禁用“检查更新”。
- 批量检查期间禁用“检查更新”，避免重复触发。
- 单个来源失败不影响其它来源检查。
- 检查失败的来源行内显示“检查失败”，具体错误由 Sonner 展示。
- 检查结束后刷新 `listSkillSources()`，确保后端 `scanStatus` 与页面一致。
- 如果当前选中来源被检查或应用，刷新其 Entry 列表。

## 直接应用更新策略

点击“有更新”后，页面从 `sourceDiffs[source.id]` 读取 diff：

- 如果没有 `targetCommitSha`，提示“缺少目标版本，无法应用更新”。
- 如果没有可应用 `entryId`，提示“没有可应用的 Skill Entry”。
- 否则调用 `applySkillSourceUpdate({ sourceId, targetCommitSha, entryIds })`。

成功后：

- 关闭该来源的 `updateAvailable` 前端状态。
- 刷新 `listSkillSources()`、当前来源 Entry 和 `listInstalledSkills()`。
- 使用 Sonner success 提示已应用更新。

失败后：

- 使用 Sonner error 展示失败原因。
- 状态从 `applying` 回到 `updateAvailable`，允许用户重试。

## Sonner 使用规则

通过 shadcn MCP 确认添加命令：

```bash
bunx shadcn@latest add @shadcn/sonner
```

项目使用 `pnpm`，实际执行时可采用等价命令：

```bash
pnpm dlx shadcn@latest add @shadcn/sonner
```

使用规则：

- 成功：`toast.success(...)`
- 失败：`toast.error(...)`
- 长操作结束汇总：`toast.info(...)` 或 `toast.success(...)`
- 页面不再渲染 `error` / `notice` 的内嵌 `Alert`
- 业务错误文案优先使用后端返回的 `Error.message`，未知错误使用明确兜底文案

## 变更流转

```mermaid
flowchart LR
  A["来源: 用户点击检查更新"] --> B["处理: checkAllSources"]
  B --> C["状态: checkingSourceIds 增加 sourceId"]
  C --> D["处理: checkSkillSourceUpdate"]
  D --> E["状态: sourceDiffs 写入 diff"]
  E --> F["状态: sourceUpdateStates 写入 current/updateAvailable/failed"]
  F --> G["结果: SkillSourcePanel 重绘状态"]
  G --> H["来源: 用户点击 有更新"]
  H --> I["处理: applySourceUpdate"]
  I --> J["状态: applyingSourceIds 增加 sourceId"]
  J --> K["处理: applySkillSourceUpdate"]
  K --> L["状态: 刷新 sources / entries / installedSkills"]
  L --> M["结果: Sonner success"]
  K -.失败.-> N["状态: 恢复 updateAvailable"]
  N --> O["结果: Sonner error"]
```

状态职责：

- `checkingSourceIds` 和 `applyingSourceIds` 表达短生命周期操作态。
- `sourceDiffs` 保存“检查结果到应用更新”之间的必要上下文。
- `sourceUpdateStates` 用于避免页面完全依赖后端持久状态，保证刚检查后的 UI 立即反馈。
- 后端仍是最终事实来源，列表刷新后以后端数据校准页面。

## 错误处理

错误不再占用页面结构，统一走 Sonner：

- 加载 Source 失败：`toast.error('加载 Skill Source 失败')`
- 批量检查部分失败：每个失败来源显示错误 toast；批量结束后可追加汇总 toast。
- 应用更新失败：显示具体错误，行内状态允许重试。
- 导入 Source 失败：保留弹窗输入，不关闭弹窗，错误 toast 展示原因。
- 回退失败：错误 toast 展示原因。

## 测试与验证

前端验证：

```bash
pnpm lint
pnpm build
```

人工验证路径：

1. 访问 `/console/skills`。
2. 在 `Skill Sources` 视图点击 Tab 旁边“检查更新”。
3. 确认所有行进入“正在检查”。
4. 确认可更新来源显示“有更新”。
5. 点击“有更新”，确认直接应用更新，并出现 Sonner 成功提示。
6. 模拟接口失败，确认页面不再出现内嵌错误条，失败通过 Sonner 展示。
7. 切换到 `运行态 Skills`，确认已安装 Skill 刷新后的快照状态正确。

## 文档约束

后续 AI 或开发者修改技能配置页时遵循：

- 短生命周期操作反馈使用 Sonner。
- 不在技能配置页主体中新增页面内错误条，除非错误需要长期占位并影响页面决策。
- 行级可恢复错误应显示状态，错误详情用 toast 承载。
- 批量动作失败时不应阻断全部结果展示，必须保留已成功来源的状态。
