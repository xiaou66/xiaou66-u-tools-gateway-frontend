# Audit Log 筛选控件实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 Audit Log 增加覆盖历史值的远程筛选候选接口和可搜索组合框，同时保留现有精确查询契约与中文文案规则。

**Architecture:** 后端在审计查询域内提供统一的 `filter-options` 分页接口，从审计日志 distinct 值生成候选，再用当前配置补充安全展示名称和删除状态。前端新增远程 `AuditFilterCombobox`，通过 Popover + Command 实现防抖搜索、分页、清空和错误重试，Audit Log 筛选器只在用户点击查询后提交已选稳定值。

**Tech Stack:** Spring Boot、MyBatis、PostgreSQL、Sa-Token、React 19、TypeScript、shadcn/ui radix-nova、Radix Popover、Command、Vitest、React Testing Library、pnpm。

## Global Constraints

- 候选必须覆盖审计历史中出现过的值，包括当前已停用或物理删除的资源。
- UI 中已有中文术语优先使用中文；`Token` 和 `MCP Server` 按现有约定保留英文。
- UI 展示标签与后端提交值分离，提交仍使用稳定 key、ID 或英文枚举值。
- Project 与 Scenario 基于审计历史联动，不强制依赖当前配置关系。
- 选择器只允许提交真实候选，不允许提交候选列表外的自由文本。
- 候选接口只要求 `ai:audit:read`，不追加资源管理权限。
- 所有关键词、联动参数和 distinct 查询使用参数化 SQL；不得拼接用户输入。
- 现有审计列表仍是精确等值查询，只有用户点击“查询”才提交筛选草稿。

---

### Task 1: 实现审计历史候选接口

**Files:**
- Create: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/controller/admin/vo/AdminAiMcpAuditFilterOptionsReqVO.java`
- Create: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/controller/admin/vo/AdminAiMcpAuditFilterOptionRespVO.java`
- Modify: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/controller/admin/AdminAiMcpAuditController.java`
- Modify: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryService.java`
- Modify: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryServiceImpl.java`
- Modify: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/java/com/ai/gateway/module/ai/audit/dal/mapper/AiMcpAuditLogMapper.java`
- Modify: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main/resources/com/ai/gateway/module/ai/audit/dal/mapper/AiMcpAuditLogMapper.xml`
- Create: `application/ai-gateway-application/src/main/resources/db/migration/V20260718__audit_filter_options.sql`
- Test: `application/ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/test/java/com/ai/gateway/module/ai/audit/service/AiMcpAuditQueryServiceImplTest.java`

**Interfaces:**
- Consumes: existing `AdminAiMcpAuditPageReqVO`, audit table, current Project/Scenario/Server/Token tables, `PageParam` and `PageResult`.
- Produces: `GET /admin/ai/audit-logs/filter-options` protected by `AI_AUDIT_READ`; the frontend consumes `PageResult<AdminAiMcpAuditFilterOptionRespVO>`.

- [ ] **Step 1: 写入失败的服务测试**

在 `AiMcpAuditQueryServiceImplTest` 增加一个服务测试，固定请求字段和历史候选行为：

```java
@Test
void filterOptions_shouldUseAuditHistoryAndReturnDeletedMarker() {
    AdminAiMcpAuditFilterOptionsReqVO req = new AdminAiMcpAuditFilterOptionsReqVO();
    req.setField("server");
    req.setKeyword("legacy");
    req.setPageNo(1);
    req.setPageSize(20);
    Page<AdminAiMcpAuditFilterOptionRespVO> page = new Page<>(1, 20);
    page.setRecords(List.of(option("legacy-server", "已删除 MCP Server（legacy-server）", true)));
    page.setTotal(1);
    when(auditLogMapper.selectServerFilterOptions(any(Page.class), eq(req))).thenReturn(page);

    PageResult<AdminAiMcpAuditFilterOptionRespVO> result = service.filterOptions(req);

    assertThat(result.getList()).singleElement().satisfies(item -> {
        assertThat(item.getValue()).isEqualTo("legacy-server");
        assertThat(item.getLabel()).contains("已删除 MCP Server");
        assertThat(item.getDeleted()).isTrue();
    });
}
```

Expected: FAIL because the request/response types, service method and mapper method do not exist.

- [ ] **Step 2: 运行后端定向测试确认失败**

Run from `application/`:

```bash
mvn -pl ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service -am -Dtest=AiMcpAuditQueryServiceImplTest test
```

Expected: compilation failure naming the missing filter-options contract.

- [ ] **Step 3: 添加请求、响应和服务契约**

请求对象固定以下字段，并在服务层校验：

```java
public class AdminAiMcpAuditFilterOptionsReqVO extends PageParam {
    private String field;
    private String keyword;
    private String projectKey;
    private String scenarioKey;
    private String toolSource;
    private String serverKey;
}
```

响应对象固定安全字段：

```java
public class AdminAiMcpAuditFilterOptionRespVO {
    private String value;
    private String label;
    private Boolean deleted;
    private LocalDateTime lastSeenAt;
}
```

在 `AiMcpAuditQueryService` 增加 `PageResult<AdminAiMcpAuditFilterOptionRespVO> filterOptions(AdminAiMcpAuditFilterOptionsReqVO req)`，控制器增加 `@GetMapping("/filter-options")` 并复用 `@SaCheckPermission(AI_AUDIT_READ)`。

- [ ] **Step 4: 实现参数校验和分支路由**

服务层只允许五个字段，并按字段调用专用 mapper 方法，不使用 `${field}` 拼接 SQL：

```java
return switch (req.getField()) {
    case "project" -> page(auditLogMapper.selectProjectFilterOptions(page, req));
    case "scenario" -> page(auditLogMapper.selectScenarioFilterOptions(page, req));
    case "token" -> page(auditLogMapper.selectTokenFilterOptions(page, req));
    case "server" -> page(auditLogMapper.selectServerFilterOptions(page, req));
    case "tool" -> page(auditLogMapper.selectToolFilterOptions(page, req));
    default -> throw exception(GlobalErrorCodeConstants.BAD_REQUEST, "审计筛选字段不合法");
};
```

同时复用现有 `toolSource` 枚举校验，限制 `pageSize` 不超过 50；空关键词表示按最近出现时间加载第一页。

- [ ] **Step 5: 添加五个参数化 distinct 查询**

每个 mapper 查询都必须返回 `value`、安全 `label`、删除标记和 `MAX(l.create_time)`，以最近时间倒序、稳定值正序排列。Project 查询使用 `LEFT JOIN ai_project` 补充 `display_name/name`；Scenario 使用 `LEFT JOIN ai_scenario`；Server 使用 `LEFT JOIN ai_mcp_server`；Token 使用 `LEFT JOIN ai_mcp_access_token`；工具直接以审计 `tool_name` 为稳定值并按 `toolSource`、`serverKey`、`projectKey`、`scenarioKey` 过滤。

SQL 只通过 MyBatis `#{req.keyword}` 等参数传入关键词，例如：

```xml
<if test="req.keyword != null and req.keyword != ''">
    AND (l.project_key ILIKE CONCAT('%', #{req.keyword}, '%')
         OR p.name ILIKE CONCAT('%', #{req.keyword}, '%'))
</if>
```

不得把 `field`、关键词或联动值插入 `${...}`。

- [ ] **Step 6: 添加查询索引迁移并验证计划**

在 `V20260718__audit_filter_options.sql` 添加与 distinct/联动搜索对应的索引，至少覆盖 `project_key`、`scenario_key`、`server_key`、`tool_name`、`token_id`、`tool_source` 与 `create_time` 的组合；迁移必须使用 `CREATE INDEX IF NOT EXISTS`，不修改既有索引。

用 PostgreSQL `EXPLAIN` 检查五个查询在关键词为空时不会对无界结果执行全表排序；关键词搜索若无法使用普通索引，必须限制页大小和候选结果上限。

- [ ] **Step 7: 运行后端测试确认通过**

Run:

```bash
mvn -pl ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service -am -Dtest=AiMcpAuditQueryServiceImplTest test
```

Expected: 审计查询服务测试全部通过，覆盖非法字段、非法来源、分页边界、历史删除标记和联动参数。

- [ ] **Step 8: 提交后端候选接口**

```bash
git -C ../application add ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/main ai-gateway-application/src/main/resources/db/migration/V20260718__audit_filter_options.sql ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service/src/test
git -C ../application commit -m "新增审计筛选历史候选接口"
```

### Task 2: 增加前端候选 API 与远程组合框

**Files:**
- Create via shadcn CLI: `src/shared/components/ui/command.tsx`
- Modify: `src/features/ai-config/types.ts`
- Modify: `src/features/ai-config/api/auditLogs.ts`
- Create: `src/features/ai-config/api/auditLogs.test.ts`
- Create: `src/pages/console/audit/components/AuditFilterCombobox.tsx`
- Create: `src/pages/console/audit/components/AuditFilterCombobox.test.tsx`

**Interfaces:**
- Consumes: Task 1 `filter-options` endpoint and `PageResult` contract.
- Produces: `pageAuditFilterOptions(request)` and a single-select component with `value`, `option`, `field`, `dependencies`, `resetVersion`, `onValueChange`, and `onContractError` props.

- [ ] **Step 1: 检查并添加 shadcn Command**

Run from `frontend/`:

```bash
pnpm dlx shadcn@latest add command --dry-run
pnpm dlx shadcn@latest add command
```

Review the generated `src/shared/components/ui/command.tsx`; preserve the project alias and radix-nova style. Do not overwrite unrelated components.

- [ ] **Step 2: 写入 API 层失败测试**

在 `auditLogs.test.ts` 固定请求映射：

```ts
it('按字段和联动条件请求审计候选', async () => {
  vi.mocked(apiGet).mockResolvedValue({ list: [], total: 0 })
  await pageAuditFilterOptions({
    field: 'scenario',
    keyword: '编程',
    projectKey: 'gateway',
    pageNo: 2,
    pageSize: 20,
  })
  expect(apiGet).toHaveBeenCalledWith('/admin/ai/audit-logs/filter-options', {
    field: 'scenario',
    keyword: '编程',
    projectKey: 'gateway',
    pageNo: 2,
    pageSize: 20,
  })
})
```

Expected: FAIL because the type and API function do not exist.

- [ ] **Step 3: 添加候选类型与 API 函数**

在 `types.ts` 添加：

```ts
export type AuditFilterField = 'project' | 'scenario' | 'token' | 'server' | 'tool'
export type AuditFilterOption = {
  value: string
  label: string
  deleted?: boolean
  lastSeenAt?: string
}
export type AuditFilterOptionsRequest = PageParam & {
  field: AuditFilterField
  keyword?: string
  projectKey?: string
  scenarioKey?: string
  toolSource?: AuditToolSource
  serverKey?: string
}
```

在 `auditLogs.ts` 添加 `pageAuditFilterOptions(request): Promise<PageResult<AuditFilterOption>>`，固定请求路径为 `/admin/ai/audit-logs/filter-options`。

- [ ] **Step 4: 运行 API 测试确认通过**

Run: `pnpm test --run src/features/ai-config/api/auditLogs.test.ts`

Expected: API 请求路径、分页字段和联动参数全部匹配。

- [ ] **Step 5: 写入组合框失败测试**

测试必须覆盖选择、清空、重置版本、延迟请求丢弃和错误重试：

```tsx
it('只允许选择候选并在选择后回传完整选项', async () => {
  mockedPageAuditFilterOptions.mockResolvedValue({
    list: [{ value: 'gateway', label: '网关项目（gateway）' }],
    total: 1,
  })
  const onValueChange = vi.fn()
  render(<AuditFilterCombobox field="project" value={null} onValueChange={onValueChange} />)
  await user.click(screen.getByRole('combobox', { name: '项目' }))
  await user.click(await screen.findByRole('option', { name: '网关项目（gateway）' }))
  expect(onValueChange).toHaveBeenCalledWith({ value: 'gateway', label: '网关项目（gateway）' })
})
```

Expected: FAIL because the component does not exist.

- [ ] **Step 6: 实现远程组合框状态机**

组件内部必须维护 `open`、输入关键词、防抖关键词、候选列表、总数、下一页、加载状态、失败页和请求序列号；关键词变化立即使旧请求失效，250ms 后加载第一页；滚动接近列表底部时加载下一页；选择后关闭弹层。

组件触发器保持稳定的可访问语义：

```tsx
<Button role="combobox" aria-expanded={open} aria-label={label} className="w-full justify-between">
  <span className="truncate">{value?.label ?? emptyLabel}</span>
  <ChevronDown data-icon="inline-end" />
</Button>
```

候选项使用 `role="option"` 与 `aria-selected`，失败状态提供“重试”按钮，不能把异常静默吞掉。

- [ ] **Step 7: 运行组合框测试确认通过**

Run: `pnpm test --run src/pages/console/audit/components/AuditFilterCombobox.test.tsx`

Expected: 选择、清空、重置、分页、旧响应丢弃、错误重试和键盘交互全部通过。

- [ ] **Step 8: 提交前端组合框基础设施**

```bash
git add src/shared/components/ui/command.tsx src/features/ai-config/types.ts \
  src/features/ai-config/api/auditLogs.ts src/features/ai-config/api/auditLogs.test.ts \
  src/pages/console/audit/components/AuditFilterCombobox.tsx \
  src/pages/console/audit/components/AuditFilterCombobox.test.tsx
git commit -m "新增审计筛选远程组合框"
```

### Task 3: 集成 Audit Log 筛选器与中文枚举

**Files:**
- Modify: `src/pages/console/audit/components/AuditLogFilters.tsx`
- Modify: `src/pages/console/audit/AuditLogsPage.test.tsx`
- Create or Modify: `src/pages/console/audit/components/AuditLogFilters.test.tsx`

**Interfaces:**
- Consumes: Task 2 `AuditFilterCombobox`, `AuditFilterOption`, `pageAuditFilterOptions`。
- Produces: 现有 `AuditLogFiltersValue` 和 `onSubmit` 契约不变。

- [ ] **Step 1: 写入筛选器失败测试**

验证八个字段的控件和中文显示：

```tsx
expect(screen.getByRole('combobox', { name: '项目' })).toBeInTheDocument()
expect(screen.getByRole('combobox', { name: '场景' })).toBeInTheDocument()
expect(screen.getByRole('combobox', { name: 'Token ID' })).toBeInTheDocument()
expect(screen.getByRole('combobox', { name: 'MCP Server' })).toBeInTheDocument()
expect(screen.getByRole('combobox', { name: '工具名称' })).toBeInTheDocument()
expect(screen.getByRole('combobox', { name: '工具来源' })).toBeInTheDocument()
expect(screen.getByRole('combobox', { name: '结果状态' })).toBeInTheDocument()
```

同时验证原有文本输入不存在，工具来源选项显示“内置工具 / 外部 MCP”，结果状态显示“成功 / 失败 / 结果未知”。

- [ ] **Step 2: 替换资源文本字段**

把 Project、Scenario、Token ID、MCP Server、工具名称替换为 `AuditFilterCombobox`，把父级草稿中的字符串或数字转换为完整 `AuditFilterOption` 视图状态；选中时只写回稳定值：

```ts
const updateOption = (field: AuditFilterField, option: AuditFilterOption | null) => {
  setDraft((current) => ({
    ...current,
    ...(field === 'token' ? { tokenId: option ? Number(option.value) : undefined } : {}),
    ...(field === 'project' ? { projectKey: option?.value } : {}),
    ...(field === 'scenario' ? { scenarioKey: option?.value } : {}),
    ...(field === 'server' ? { serverKey: option?.value } : {}),
    ...(field === 'tool' ? { toolName: option?.value } : {}),
  }))
}
```

实现时清理已变成 `undefined` 的字段，确保提交对象不携带空字符串。

- [ ] **Step 3: 集成 Project-Scenario 联动**

Project 组合框选择后把 `projectKey` 作为 Scenario 的依赖；Scenario 变化不反向清空 Project。Project 变化时请求新的 Scenario 候选并在当前值不属于新候选时清除 `scenarioKey`。

- [ ] **Step 4: 中文化两个稳定枚举**

保持提交值不变，只替换标签：

```tsx
const TOOL_SOURCE_OPTIONS = [
  { value: 'BUILTIN', label: '内置工具' },
  { value: 'EXTERNAL_MCP', label: '外部 MCP' },
] as const
const RESULT_STATUS_OPTIONS = [
  { value: 'SUCCESS', label: '成功' },
  { value: 'FAILED', label: '失败' },
  { value: 'UNKNOWN', label: '结果未知' },
] as const
```

“全部来源”和“全部状态”仍映射为空筛选，不发送 `ALL`。

- [ ] **Step 5: 更新页面集成测试**

在 `AuditLogsPage.test.tsx` 验证选中候选后最终请求仍是原有精确字段：

```tsx
expect(mockedPageAuditLogs).toHaveBeenLastCalledWith(expect.objectContaining({
  projectKey: 'gateway',
  scenarioKey: 'coding',
  tokenId: 9,
  serverKey: 'context7',
  toolName: 'list_projects',
  toolSource: 'BUILTIN',
  resultStatus: 'SUCCESS',
}))
```

另测重置后候选组件显示空状态、请求对象不含这些字段。

- [ ] **Step 6: 运行页面定向测试确认通过**

Run:

```bash
pnpm test --run src/pages/console/audit/AuditLogsPage.test.tsx src/pages/console/audit/components/AuditLogFilters.test.tsx
```

Expected: 页面请求字段、中文枚举、联动清理和重置行为全部通过。

- [ ] **Step 7: 提交筛选器集成**

```bash
git add src/pages/console/audit/components/AuditLogFilters.tsx \
  src/pages/console/audit/AuditLogsPage.test.tsx \
  src/pages/console/audit/components/AuditLogFilters.test.tsx
git commit -m "接入审计筛选历史候选控件"
```

### Task 4: 全量验证与视觉验收

**Files:**
- Modify if needed: `frontend/docs/superpowers/specs/2026-07-18-audit-log-filter-controls-design.md`
- Verify: all changed frontend and application test modules

**Interfaces:**
- Consumes: Tasks 1-3 committed contracts.
- Produces: 可在三种视口下使用、可审计历史检索的筛选体验。

- [ ] **Step 1: 运行前端完整验证**

```bash
pnpm test --run
pnpm build
pnpm lint
git diff --check
```

Expected: 所有测试通过、构建成功、lint 不新增 warning、无空白错误。

- [ ] **Step 2: 运行后端相关验证**

```bash
cd ../application
mvn -pl ai-gateway-modules/ai-gateway-ai/ai-gateway-ai-service -am test
```

Expected: AI Gateway 服务模块测试通过，筛选候选接口和原审计分页查询均无回归。

- [ ] **Step 3: 视觉与交互验收**

在已登录的内置浏览器中访问 `/console/audit-logs`，检查 `1440x900`、`1280x800`、`768x1024`：

- Project、Scenario、Token ID、MCP Server、工具名称可以搜索并选择；候选加载、空结果、错误重试可见。
- Project 改变后 Scenario 候选正确收窄；历史候选不会因当前配置解绑而消失。
- 工具来源和结果状态显示中文，提交值仍为英文枚举。
- 筛选栏、候选弹层和错误文案不重叠、不横向溢出。
- 点击“查询”才发起列表请求，点击“重置”清空全部状态。

- [ ] **Step 4: 最终工作树核对**

```bash
git -C ../application status --short --branch
git status --short --branch
git log -8 --oneline
```

Expected: 两个仓库只包含本功能的已提交变更；不创建 Tag，不推送远端。

