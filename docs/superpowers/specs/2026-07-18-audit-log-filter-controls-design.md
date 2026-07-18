# Audit Log 筛选控件设计

## 1. 文档信息

- 状态：已确认，待文档复审
- 日期：2026-07-18
- 受众：U-AI Gateway 前后端维护者
- 目标：把 Audit Log 的高频资源筛选改造成覆盖历史值的可搜索选择器，同时保留审计查询的精确匹配语义。
- 研究依据：[Audit Log 筛选控件与选项数据研究](../research/2026-07-18-audit-log-filter-controls.md)

## 2. 已确认原则

- 候选必须覆盖审计历史中出现过的值，包括当前已停用或物理删除的资源。
- UI 中已有中文术语优先使用中文；`Token` 和 `MCP Server` 按现有约定保留英文。
- UI 展示标签与后端提交值分离：标签可以是中文名称，提交仍使用稳定 key、ID 或英文枚举值。
- Project 与 Scenario 基于审计历史联动，不强制依赖当前配置关系。
- 选择器只允许提交真实候选，不允许提交候选列表外的自由文本。
- 仍由用户点击“查询”后才请求审计列表，输入和选择只修改页面筛选草稿。

## 3. 字段与控件矩阵

| 字段 | 控件 | 展示规则 | 提交值 |
| --- | --- | --- | --- |
| 调用时间 | 日期时间范围选择器 | 保留当前中文日期时间交互和快捷范围 | `startTime`、`endTime` |
| Project | 可搜索组合框 | 中文名称 + `projectKey`；无当前资源时标记已删除 | `projectKey` |
| Scenario | 可搜索组合框 | 中文名称 + `scenarioKey`；按 Project 历史值收窄 | `scenarioKey` |
| Token ID | 远程分页组合框 | 安全展示名 + `#ID`；删除后显示“已删除 Token” | `tokenId` |
| MCP Server | 可搜索组合框 | 名称 + key；删除后显示“已删除 MCP Server” | `serverKey` |
| 工具名称 | 可搜索组合框 | 有中文展示名优先显示中文，否则显示原始工具名 | `toolName` |
| 工具来源 | 普通下拉 | `全部来源 / 内置工具 / 外部 MCP` | `BUILTIN` / `EXTERNAL_MCP` |
| 结果状态 | 普通下拉 | `全部状态 / 成功 / 失败 / 结果未知` | `SUCCESS` / `FAILED` / `UNKNOWN` |

调用时间不改造成普通下拉：它是连续的起止范围，且支持只填写一端；快捷时间段继续保留在范围弹层内部。

## 4. 审计候选接口

新增审计域专用只读接口，统一复用 `ai:audit:read`：

```http
GET /admin/ai/audit-logs/filter-options
  ?field=project|scenario|token|server|tool
  &keyword=
  &projectKey=
  &scenarioKey=
  &toolSource=
  &serverKey=
  &pageNo=1
  &pageSize=20
```

候选响应只暴露筛选所需的安全摘要：

```ts
/** 审计筛选候选项。value 始终是查询接口可接受的稳定值。 */
export type AuditFilterOption = {
  value: string
  label: string
  deleted?: boolean
  lastSeenAt?: string
}
```

接口规则：

- `field` 仅接受 `project`、`scenario`、`token`、`server`、`tool`；非法值明确返回参数错误。
- Project、Scenario、MCP Server、工具从审计表做 `distinct`，再补充当前资源中文名称。
- Token 从审计表的 `token_id` 做 `distinct`，可关联当前 Token 时补充安全展示名；无法关联时标记删除。
- Scenario 接受可选 `projectKey`，工具接受可选 `projectKey`、`scenarioKey`、`toolSource`、`serverKey`。
- 关键词只用于候选搜索，最终审计查询仍是精确等值匹配。
- 默认分页 20，服务端限制最大页大小；排序优先最近出现时间，再按稳定值排序。
- 不返回 Token 凭证、哈希、完整配置或调用正文。
- 查询失败返回明确错误，前端不得静默退回自由文本输入。

## 5. 联动与状态流转

```mermaid
flowchart LR
    A["来源：用户输入关键词或选择条件"] --> B["处理：前端防抖并请求候选接口"]
    B --> C["状态：分页候选与加载状态"]
    C --> D["结果：用户选择稳定 key 或 ID"]
    D --> E["状态：筛选草稿"]
    E --> F["处理：Project 改变后刷新 Scenario 历史候选"]
    F --> G{"当前 Scenario 是否仍在新 Project 历史候选中"}
    G -->|是| E
    G -->|否| H["结果：清空 Scenario 草稿"]
    H --> E
    E --> I["来源：用户点击查询"]
    I --> J["结果：现有 Audit Log 精确分页请求"]
```

Project 改变不会按当前配置的绑定关系强制清除 Scenario；只有新 Project 的审计历史候选中确实不存在当前 Scenario 时才清除，避免隐藏已解绑但仍可检索的历史组合。

## 6. 前端交互

- 新增公共 `AuditFilterCombobox`，组合 shadcn `Popover` 与 `Command` 原语。
- 单选、可清空、键盘上下移动、Enter 选择、Escape 关闭。
- 聚焦或输入时远程搜索，约 250ms 防抖；结果分页，不一次性加载全量候选。
- 加载中显示加载状态，空结果显示“没有匹配项”，请求失败显示可重试错误。
- 选中后展示中文标签和稳定 key/ID；已删除项显示删除状态。
- 现有“重置”清空全部组合框、日期范围和联动草稿。
- 桌面端沿用当前筛选网格，移动端保持单列，不产生横向滚动。

## 7. 权限与安全边界

- 候选接口只检查 `ai:audit:read`，不要求 Project、Scenario、MCP Server 或 Token 管理权限。
- 选项查询只返回安全展示字段；Token 永远只返回 ID 和安全名称。
- 后端仍对 `toolSource`、`resultStatus` 执行固定枚举校验。
- 所有 distinct、关键词和联动参数使用参数化查询；不得拼接用户输入到 SQL。
- 实施前检查 distinct 查询的索引、上限和超时，避免审计表全表扫描影响在线查询。

## 8. 测试与验收

后端测试覆盖：

- 五种 `field` 的关键词、分页、排序和联动条件。
- 已删除 Project、Scenario、Token、MCP Server 的历史候选仍可返回。
- 当前资源存在时补充中文名称，删除后返回删除标记。
- `ai:audit:read` 权限与非法参数校验。
- 最大页大小、空关键词、空结果和查询错误。

前端测试覆盖：

- 字段到控件的映射和中文标签。
- 防抖、分页参数、加载/空结果/错误重试。
- 选择、清空、重置、Project-Scenario 联动。
- 只在点击“查询”后提交，现有请求字段保持不变。
- 键盘可访问性和移动端布局。

视觉验收视口：`1440x900`、`1280x800`、`768x1024`。筛选栏、弹出候选、错误信息和按钮不得重叠或横向溢出。

## 9. 非目标与阶段边界

- 不修改 Audit Log 主查询的精确匹配语义。
- 不给审计页面追加资源管理权限。
- 不把连续时间范围改造成固定时间段下拉。
- 不在本阶段增加模糊审计查询、保存筛选方案或多选筛选。
- 本功能作为一个完整交付，避免先上线一套半成品下拉和一套旧文本输入并存。
