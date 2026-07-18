# Audit Log 筛选控件与选项数据研究

> 研究日期：2026-07-18  
> 研究范围：`调用时间`、`Project`、`Scenario`、`Token ID`、`MCP Server`、`工具名称`、`工具来源`、`结果状态`。  
> 来源原则：结论优先依据本仓库前后端源代码、数据库迁移和现有接口契约；控件选择仅补充引用 W3C WAI-ARIA Authoring Practices Guide（APG）一手可访问性文档。在线来源访问日期均为 2026-07-18。

## 结论摘要

1. **现在就应该使用普通下拉的只有“工具来源”和“结果状态”。** 后端分别把它们限制为 2 个和 3 个固定值，并在查询服务中拒绝集合外值；前端类型和现有 `Select` 与该契约一致。
2. **调用时间不能改成普通下拉。** 它是有顺序、有边界且允许只填一端的连续值范围，应继续使用现有日期时间范围选择器；“今天”“最近 24 小时”等只是范围选择器内的快捷项，不是字段本身的值域。
3. **Project、Scenario、MCP Server 适合“可搜索选择器”，但不应直接复用现有管理分页 API。** 现有接口需要各自的资源读取权限，而 Audit Log 页面只要求 `ai:audit:read`；Project、Scenario 的 key 可以更新，MCP Server 可以物理删除，当前资源列表也无法完整覆盖历史审计值。
4. **Token ID 不适合普通下拉。** Token 数量可能持续增长，且 Token 可以物理删除而审计历史保留。没有专用选项接口前应保留正整数输入；若改善体验，应做按 ID/安全展示名搜索、分页加载的远程组合框，并显式显示“已删除 Token #ID”。
5. **工具名称不适合普通下拉。** 内置工具集合较小，但外部工具名来自 MCP `tools/list` 快照，会随 Server 和同步结果变化；现有 API 只能按单个 Server 查询当前快照，无法覆盖全局历史工具名。未来应使用可搜索组合框，并由 `工具来源`、`MCP Server` 作为可选的联动收窄条件。
6. **若本次只做低风险前端调整，范围应停在两个枚举下拉的中文化。** Project、Scenario、MCP Server、Token、工具名称应在新增 Audit Log 专用选项 API 后再改，避免选项不全、额外权限导致 403 或无法查询历史记录。

## 逐字段决策矩阵

| 字段 | 值域事实 | 当前选项 API | 推荐控件 | 当前是否可直接实施 |
| --- | --- | --- | --- | --- |
| 调用时间 | 连续时间范围；开始和结束均可缺省 | 不需要 | 日期时间范围选择器，保留快捷范围 | 是，当前已经合适 |
| Project | 当前资源有限，但 key 可更新；历史值可能不在当前列表 | 有管理分页 API，但要求 `ai:project:read`，不是审计专用 | 可搜索组合框；提交 `projectKey` | **否**，先新增审计选项 API |
| Scenario | 当前资源有限，但 key 可更新；历史值可能不在当前列表 | 有管理分页 API，但要求 `ai:scenario:read`，不是审计专用 | 可搜索组合框；提交 `scenarioKey`；可按 Project 联动 | **否**，先新增审计选项 API |
| Token ID | 数量可增长；Token 可删除；历史 ID 仍可查询 | 当前用户列表范围错误；全局分页要求 `ai:mcp-token:manage-all`，且无关键词 | 远程搜索分页组合框，显示安全名称与 ID；无接口时保留正整数输入 | **否** |
| MCP Server | 当前资源有限，key 创建后稳定；Server 可物理删除但审计保留 | 有管理分页 API，但要求 `ai:mcp-server:read`，只覆盖当前资源 | 可搜索组合框；提交 `serverKey` | **否**，先覆盖历史选项 |
| 工具名称 | 内置工具较少；外部工具动态、可移除，整体不是稳定短枚举 | 仅有按 Server 查询当前工具快照 API | 可搜索组合框；可按来源/Server 联动；无接口时保留文本精确输入 | **否** |
| 工具来源 | 固定 2 项：`BUILTIN`、`EXTERNAL_MCP` | 不需要远程接口 | 普通单选下拉 | **是** |
| 结果状态 | 固定 3 项：`SUCCESS`、`FAILED`、`UNKNOWN` | 不需要远程接口 | 普通单选下拉 | **是** |

## 当前筛选契约

前端 `AuditLogPageRequest` 将八项条件直接映射为 `startTime`、`endTime`、`projectKey`、`scenarioKey`、`tokenId`、`toolSource`、`serverKey`、`toolName`、`resultStatus`，其中字符串资源字段都是精确筛选，不是模糊查询。[前端请求类型](../../src/features/ai-config/types.ts#L840)

后端请求 VO 使用同一组字段，并明确把 Project、Scenario、MCP Server 识别为稳定标识，Token 使用主键。[后端分页请求 VO](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/controller/admin/vo/AdminAiMcpAuditPageReqVO.java#L10)

MyBatis 查询对这些条件全部使用参数化等值匹配；时间范围分别使用 `>=` 和 `<=`。因此把自由文本改成受控选择不会改变查询语义，但选项源必须覆盖用户可能需要查询的全部历史值。[审计查询 SQL](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/dal/mapper/AiMcpAuditLogMapper.xml#L29)

当前前端已经把工具来源和结果状态渲染为 `Select`，其余资源字段使用文本或数字输入，调用时间使用公共日期时间范围选择器。[当前筛选组件](../../src/pages/console/audit/components/AuditLogFilters.tsx#L54)

## 可直接使用普通下拉的字段

### 工具来源

工具来源是严格枚举：

- `BUILTIN`：Gateway 内置上下文工具。
- `EXTERNAL_MCP`：Gateway 代理的外部 MCP 工具。

后端常量只声明这两项，[`AiMcpConstants`](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/common/AiMcpConstants.java#L35)；审计查询服务使用 `Set.of(...)` 校验并拒绝其他值，[`AiMcpAuditQueryServiceImpl`](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryServiceImpl.java#L25)；前端联合类型也只有这两项。[前端审计类型](../../src/features/ai-config/types.ts#L792)

**决策：**保持普通单选下拉，增加中文标签“内置工具”“外部 MCP”，提交值仍保持英文常量；保留“全部来源”作为不提交 `toolSource` 的空筛选。

### 结果状态

结果状态同样是严格枚举：

- `SUCCESS`：调用明确成功。
- `FAILED`：调用明确失败。
- `UNKNOWN`：请求可能已在外部执行但响应丢失，调用方不得据此自动重试。

三项业务语义来自审计服务常量，[`AiMcpAuditService`](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditService.java#L11)；查询服务对输入执行相同的集合校验。[`AiMcpAuditQueryServiceImpl`](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryServiceImpl.java#L60)

**决策：**保持普通单选下拉，中文显示“成功”“失败”“结果未知”，提交值不变；保留“全部状态”。`UNKNOWN` 不能翻译成“失败”，否则会丢失“可能已执行”的关键调查语义。

## 不应使用普通下拉的字段

### 调用时间

后端允许空范围、仅开始、仅结束和完整范围；完整范围还要满足开始时间不晚于结束时间。[时间字段契约](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/controller/admin/vo/AdminAiMcpAuditPageReqVO.java#L17)、[范围校验](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryServiceImpl.java#L60)

**决策：**继续使用日期时间范围选择器。快捷时间段应留在弹层内帮助快速赋值，但用户仍需能编辑具体起止时间；不能把整项替换成只有“最近 7 天”等固定值的普通下拉。

### Token ID

Token 是可增长的运行数据，不是短枚举。更关键的是，用户删除 Token 时执行物理删除，但服务明确保证审计表中的 `tokenId` 历史不受影响。[Token 删除实现](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/token/service/AiMcpAccessTokenServiceImpl.java#L116) 审计查询在关联不到当前 Token 时会显示“已删除 Token #ID”，证明当前 Token 列表天然不是完整历史选项源。[审计 Token 展示回填](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryServiceImpl.java#L77)

现有三个接口都不能直接满足审计筛选：

- `/app/ai/mcp-tokens/list` 只返回当前用户自己的 Token。[用户 Token API](../../src/features/ai-config/api/mcpTokens.ts#L15)
- `/app/ai/mcp-tokens/create-options` 返回启用的 Project/Scenario 创建选项，不返回 Token。[创建选项 API](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/token/controller/app/AppAiMcpAccessTokenController.java#L50)
- `/admin/ai/mcp-tokens/page-all` 要求 `ai:mcp-token:manage-all`，而 Audit Log 页面只要求 `ai:audit:read`；分页条件也只有用户 ID 和状态，没有按 Token ID 或安全名称搜索。[全局 Token 控制器](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/token/controller/admin/AdminAiMcpAccessTokenController.java#L22)、[分页请求](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/token/controller/admin/vo/AdminAiMcpTokenPageReqVO.java#L10)

**决策：**当前保留正整数输入。未来新增审计专用远程组合框，支持按 ID 和安全展示名搜索，选项显示“名称（#ID）”；从审计日志的 distinct `token_id` 构建选项，才能包含已删除 Token。结果必须分页，不能一次性把所有 Token 放进普通下拉。

### 工具名称

内置工具当前由 `McpContextTools` 明确登记，例如 `list_projects`、`list_scenarios`、`prepare_task_context`、`recommend_capabilities`、`get_capability_context`。[内置工具声明](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/McpContextTools.java#L39)

外部工具则来自远端 MCP `tools/list`。同步时对外名称由 `server.key + "." + descriptor.name` 生成；远端移除工具后，本地快照会标记为 removed 并禁用。[工具快照同步](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/server/service/AiMcpServerServiceImpl.java#L178) 当前前端只能通过 `/admin/ai/mcp-servers/tools?serverId=...` 查询某个 Server 的当前快照，没有全局审计工具选项接口。[前端 MCP Server API](../../src/features/ai-config/api/mcpServers.ts#L50)

**决策：**在没有专用 API 时保留文本精确输入。未来使用可搜索组合框；选项应来自审计日志 distinct `tool_name`，而不是只拼接当前内置目录与当前工具快照。选项较多时按关键词远程搜索，可根据已选 `toolSource`、`serverKey` 收窄结果。

## 适合可搜索选择器、但需要新数据边界的字段

### Project

Project 管理 API 已支持按 key、name、displayName 关键词分页，[分页请求 VO](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/project/controller/admin/vo/AdminAiProjectPageReqVO.java#L7)；前端也有 `pageProjects`。[前端 Project API](../../src/features/ai-config/api/projects.ts#L16) 但它要求 `ai:project:read`，[Project 控制器](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/project/controller/admin/AdminAiProjectController.java#L34)，不能假设所有审计读取者都拥有该权限。

同时，Project 更新请求继承创建请求并允许提交 key，服务只校验新 key 唯一后整体更新，因此历史审计的旧 `projectKey` 可能不在当前 Project 列表中。[Project 更新服务](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/project/service/AiProjectServiceImpl.java#L55)

**决策：**交互上使用可搜索组合框，展示 `displayName/name + key`，提交 key；数据必须从审计专用选项接口读取，并覆盖历史 distinct key。不能静默复用 Project 管理分页。

### Scenario

Scenario 管理 API 同样支持按 key 或 name 搜索分页，[分页请求 VO](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/scenario/controller/admin/vo/AdminAiScenarioPageReqVO.java#L7)；但接口要求独立的 `ai:scenario:read` 权限。[Scenario 控制器](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/scenario/controller/admin/AdminAiScenarioController.java#L28) Scenario key 也可在更新时改变，因此当前配置列表同样可能遗漏历史值。[Scenario 更新服务](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/scenario/service/AiScenarioServiceImpl.java#L50)

**决策：**使用可搜索组合框，提交 `scenarioKey`；选择 Project 后可用该值作为服务端查询条件收窄 Scenario 选项，但不应强制联动到“当前项目关系”，否则会隐藏已经解绑的历史组合。

### MCP Server

MCP Server key 创建后稳定，更新服务会强制保留原 key。[Server 更新服务](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/server/service/AiMcpServerServiceImpl.java#L76) 这使它在当前存续资源内适合受控选择。

但 Server 支持物理删除，且删除注释明确说明审计历史不删除。[Server 删除控制器](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/server/controller/admin/AdminAiMcpServerController.java#L99) 现有分页接口只覆盖当前 Server，并要求 `ai:mcp-server:read`。[Server 分页控制器](../../../application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/mcp/server/controller/admin/AdminAiMcpServerController.java#L38)

**决策：**使用可搜索组合框，显示名称和 key，提交 key；选项应以审计日志 distinct `server_key` 为完整基线，再按能关联到的当前 Server 补充展示名。已删除项显示“已删除 MCP Server（key）”。

## 为什么不能直接拼装现有管理 API

权限码是彼此独立的：`ai:audit:read`、`ai:project:read`、`ai:scenario:read`、`ai:mcp-server:read`、`ai:mcp-token:manage-all` 都是不同权限。[前端权限目录](../../src/features/auth/permissions.ts#L43)、[后端权限目录](../../../application/ai-gateway-modules/ai-gateway-system/ai-gateway-system-api/src/main/java/com/ai/gateway/module/system/api/permission/SystemPermissionCodes.java#L43)

因此 Audit Log 页面在加载时并行调用现有管理 API 会产生两个问题：

1. 合法的审计读取者可能得到 403，筛选区行为依赖无关权限。
2. 当前资源 API 不包含改名或删除后的历史审计值，即便请求成功，选项也不完整。

项目已有更合适的先例：系统审计事件选项直接挂在审计 Controller 下，并复用 `system:audit:read`；大规模操作者选项则使用独立精简分页接口和专用 `read-options` 权限。[系统审计事件选项](../../../application/ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/controller/admin/AdminSystemAuditController.java#L52)、[用户选项接口](../../../application/ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/controller/admin/AdminSystemUserController.java#L49)、[前端远程选择器](../../src/pages/console/system-audit/components/SystemAuditOperatorSelect.tsx#L184)

Audit Log 应沿用这个边界，而不是给审计用户追加全部资源管理读取权限。

## 推荐的后续选项 API

推荐由 Audit Log 域提供只读选项查询，统一要求 `ai:audit:read`，只返回筛选必需的安全摘要：

```http
GET /admin/ai/audit-logs/filter-options?field=project&keyword=&pageNo=1&pageSize=20
```

建议行为：

- `source`、`status` 不请求接口，继续使用前后端共享的稳定枚举。
- `project`、`scenario`、`server`、`tool` 从审计日志 distinct 值查询，保证历史完整性；分页并支持关键词。
- `token` 返回 distinct `tokenId`、可用时的安全展示名以及 `deleted` 标记；不得返回明文、哈希或凭据摘要。
- `scenario` 可接收可选 `projectKey`，`tool` 可接收可选 `toolSource` 和 `serverKey`，用于缩小结果；未传联动条件时仍能搜索全部历史值。
- 服务端排序优先使用最近出现时间，再用稳定值作为并列排序，帮助排障用户先看到近期值。

```mermaid
flowchart LR
    A["来源：审计日志历史值"] --> B["处理：distinct + 关键词 + 可选联动条件"]
    C["来源：当前资源展示名"] --> D["处理：仅补充安全显示信息"]
    B --> E["状态：分页筛选选项"]
    D --> E
    E --> F["结果：可搜索组合框"]
    F --> G["处理：提交稳定 key 或 ID"]
    G --> H["结果：现有审计精确查询"]
```

## 控件与可访问性依据

W3C WAI-ARIA APG 将 Combobox（组合框）定义为带有弹出建议值的输入或选择控件，并区分不可编辑、可编辑及多种自动补全行为；这适合 Project、Scenario、Token、MCP Server、工具名称等需要“搜索 + 选择”的字段。[W3C Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)

APG 对 Listbox（列表框）建议：当选项超过 7 项时应支持 type-ahead（键入定位），且过长的选项名称会降低屏幕阅读器用户的可理解性。[W3C Listbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) 由此得到本页的控件边界：

- 2 至 3 个稳定枚举使用普通 Select/Listbox。
- 数量可能超过 7 项或持续增长的资源使用可编辑 Combobox，并提供远程关键词搜索。
- 选项标签保持“展示名 + 稳定 key/ID”的短格式，详细元数据不塞进下拉行。
- 时间范围继续由专用范围控件承担，不能用 Listbox 模拟连续值选择。

## 实施优先级建议

### 第一阶段：无后端改造

- 保持调用时间、Project、Scenario、Token ID、MCP Server、工具名称的现有控件类型。
- 工具来源显示为“全部来源 / 内置工具 / 外部 MCP”。
- 结果状态显示为“全部状态 / 成功 / 失败 / 结果未知”。

### 第二阶段：新增审计专用选项查询

- 先实现 Project、Scenario、MCP Server 的可搜索组合框。这三项辨识度高，常用于组合排障。
- 再实现工具名称的远程搜索及来源/Server 联动。
- Token ID 最后实现远程分页搜索，因为它必须同时处理较高基数、权限敏感信息和已删除历史项。

## 边界与未知项

- 仓库没有 Audit Log 各字段 distinct 基数的生产统计，不能声称 Project、Scenario 或工具选项一定小于某个数量；因此推荐可搜索、可分页，而不是固定一次性加载。
- 当前 Audit Log API 只做精确匹配；本文没有建议将服务端语义改为模糊筛选。Combobox 的关键词只用于查找选项，最终仍提交一个确定的 key、名称或 ID。
- 本研究不包含源代码实现、数据库索引设计或 API 性能压测。若进入实施，应先为 distinct 选项查询确认索引和查询上限。
