# 系统审计下拉筛选实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为系统审计提供后端统一事件目录、最小权限用户选项接口，以及中文事件下拉和可搜索分页操作者下拉。

**Architecture:** 后端仓库 `application/` 先建立事件目录与 `system:user:read-options` 权限，并分别通过审计接口和用户接口暴露稳定契约；前端仓库 `frontend/` 再消费这些契约，不保留事件名称副本。操作者下拉使用页面私有远程选择组件，按需加载、搜索、防止旧响应覆盖并滚动分页。

**Tech Stack:** Java 25、Spring Boot、Sa-Token、MyBatis-Plus、Flyway、JUnit 5、React 19、TypeScript 6、Radix UI、Vitest、Testing Library、Oxlint、Vite

## Global Constraints

- 不考虑多租户。
- 后端事件目录是事件码、中文名称和业务顺序的唯一事实源。
- 新权限固定为 `system:user:read-options`，保持 `domain:resource:action` 三段式。
- 用户选项接口只返回 `id / username / displayName`，包含启用和禁用用户。
- 操作者每页固定请求 20 条，按创建时间倒序、ID 倒序稳定排序。
- 操作者搜索同时匹配用户名和显示名称，使用 300ms 防抖。
- 事件和目标对象英文稳定值只作为协议值；界面事件选项只显示中文。
- 前端删除目标类型和目标 ID 筛选，但不删除后端兼容参数或审计详情字段。
- 下拉加载失败只显示顶部 Toast，不增加内联错误、禁用态或重试按钮。
- 非 `Error` 异常继续进入现有页面错误边界。
- 所有新增或修改的代码注释使用中文，并维护文件级、类型和方法注释。
- 后端测试必须设置 60 秒硬超时；前端修改后必须运行 `pnpm test --run`、`pnpm lint` 和 `pnpm build`。
- `application/` 与 `frontend/` 是两个独立 Git 仓库，必须分别提交，提交信息使用中文。

---

## 文件结构

### 后端仓库 `application/`

- `ai-gateway-system-api/.../SystemPermissionCodes.java`：固定权限码目录。
- `ai-gateway-application/.../V20260716__system_audit_filter_options.sql`：权限登记与内置审计员授权。
- `ai-gateway-system-service/.../audit/service/SystemAuditEventCatalog.java`：事件唯一目录。
- `ai-gateway-system-service/.../audit/controller/admin/vo/SystemAuditEventOptionRespVO.java`：事件选项响应。
- `ai-gateway-system-service/.../audit/controller/admin/vo/SystemAuditRespVO.java`：增加 `eventName`。
- `ai-gateway-system-service/.../user/controller/admin/vo/SystemUserOptionPageReqVO.java`：精简用户选项分页请求。
- `ai-gateway-system-service/.../user/controller/admin/vo/SystemUserOptionRespVO.java`：精简用户选项响应。
- `SystemAuditService`、`SystemAuditServiceImpl`、`AdminSystemAuditController`：事件目录查询和审计响应转换。
- `SystemUserService`、`SystemUserServiceImpl`、`SystemUserManagementRepository`、`AdminSystemUserController`：用户选项分页。

### 前端仓库 `frontend/`

- `src/features/auth/permissions.ts`：新增用户选项权限码。
- `src/features/system-access/types.ts`：新增事件选项、用户选项和 `eventName` 类型。
- `src/features/system-access/api/systemAudit.ts`：事件选项接口。
- `src/features/system-access/api/users.ts`：用户选项分页接口。
- `src/shared/components/ui/popover.tsx`：shadcn 风格基础弹层原语。
- `src/pages/console/system-audit/components/SystemAuditOperatorSelect.tsx`：页面私有远程操作者下拉。
- `SystemAuditFilters.tsx`、`SystemAuditPage.tsx`、`SystemAuditTable.tsx`、`SystemAuditDetailDrawer.tsx`：筛选编排和事件名称展示。

---

### Task 1: 登记用户选项权限与数据库迁移

**Repository:** `/Users/xiaou/code/u-tools-gateway/application`

**Files:**
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-api/src/main/java/com/ai/gateway/module/system/api/permission/SystemPermissionCodes.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-api/src/test/java/com/ai/gateway/module/system/api/permission/SystemPermissionCodesTest.java`
- Create: `ai-gateway-application/src/main/resources/db/migration/V20260716__system_audit_filter_options.sql`
- Modify: `ai-gateway-application/src/test/java/com/ai/gateway/migration/FlywayMigrationIntegrationTest.java`

**Interfaces:**
- Produces: `SystemPermissionCodes.SYSTEM_USER_READ_OPTIONS = "system:user:read-options"`
- Produces: 数据库权限目录项和内置 `auditor` 的角色权限关系

- [ ] **Step 1: 写权限目录失败测试**

在 `SystemPermissionCodesTest` 的期望集合中加入：

```java
"system:user:read-options"
```

在 `FlywayMigrationIntegrationTest` 增加断言：

```java
assertEquals(1, jdbcTemplate.queryForObject(
        "SELECT COUNT(*) FROM system_permission WHERE code = 'system:user:read-options' "
                + "AND domain = 'system' AND resource = 'user' AND action = 'read-options'",
        Integer.class));
assertEquals(1, jdbcTemplate.queryForObject(
        "SELECT COUNT(*) FROM system_role_permission rp "
                + "JOIN system_role r ON r.id = rp.role_id "
                + "JOIN system_permission p ON p.id = rp.permission_id "
                + "WHERE r.normalized_code = 'auditor' AND p.code = 'system:user:read-options'",
        Integer.class));
```

- [ ] **Step 2: 运行测试确认 RED**

Run from `application/` with a 60-second hard timeout:

```bash
./mvnw -pl ai-gateway-modules/ai-gateway-system/ai-gateway-system-api,ai-gateway-application -am -Dtest=SystemPermissionCodesTest,FlywayMigrationIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test
```

Expected: 权限常量或迁移不存在导致失败。

- [ ] **Step 3: 增加权限常量**

在 `SYSTEM_USER_READ` 后增加：

```java
/** 读取用于下拉选择的精简用户选项。 */
public static final String SYSTEM_USER_READ_OPTIONS = "system:user:read-options";
```

并把 `SYSTEM_USER_READ_OPTIONS` 加入 `SystemPermissionCodes.ALL`。

- [ ] **Step 4: 新增 Flyway 迁移**

创建 `V20260716__system_audit_filter_options.sql`：

```sql
INSERT INTO system_permission (code, name, description, domain, resource, action, display_order)
VALUES ('system:user:read-options', '读取用户选项', '读取用于受控下拉选择的精简用户列表',
        'system', 'user', 'read-options', 15)
ON CONFLICT (code) DO NOTHING;

INSERT INTO system_role_permission (role_id, permission_id)
SELECT role.id, permission.id
FROM system_role role
JOIN system_permission permission ON permission.code = 'system:user:read-options'
WHERE role.normalized_code = 'auditor'
ON CONFLICT (role_id, permission_id) DO NOTHING;
```

- [ ] **Step 5: 运行测试确认 GREEN**

重新运行 Step 2 命令。

Expected: `SystemPermissionCodesTest` 和 `FlywayMigrationIntegrationTest` 通过。

- [ ] **Step 6: 提交后端权限变更**

```bash
git add ai-gateway-modules/ai-gateway-system/ai-gateway-system-api/src/main/java/com/ai/gateway/module/system/api/permission/SystemPermissionCodes.java ai-gateway-modules/ai-gateway-system/ai-gateway-system-api/src/test/java/com/ai/gateway/module/system/api/permission/SystemPermissionCodesTest.java ai-gateway-application/src/main/resources/db/migration/V20260716__system_audit_filter_options.sql ai-gateway-application/src/test/java/com/ai/gateway/migration/FlywayMigrationIntegrationTest.java
git commit -m "增加用户选项读取权限"
```

---

### Task 2: 建立后端事件目录并统一审计事件名称

**Repository:** `/Users/xiaou/code/u-tools-gateway/application`

**Files:**
- Create: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/service/SystemAuditEventCatalog.java`
- Create: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/controller/admin/vo/SystemAuditEventOptionRespVO.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/controller/admin/vo/SystemAuditRespVO.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/service/SystemAuditService.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/service/SystemAuditServiceImpl.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit/controller/admin/AdminSystemAuditController.java`
- Create: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/test/java/com/ai/gateway/module/system/audit/service/SystemAuditEventCatalogTest.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/test/java/com/ai/gateway/module/system/audit/service/SystemAuditServiceImplTest.java`

**Interfaces:**
- Produces: `SystemAuditEventCatalog.options(): List<EventDefinition>`
- Produces: `SystemAuditEventCatalog.labelOf(String): String`
- Produces: `SystemAuditService.listEventOptions(): List<SystemAuditEventOptionRespVO>`
- Produces: `GET /admin/system/audit-logs/event-options`
- Produces: `SystemAuditRespVO.eventName`

- [ ] **Step 1: 写事件目录和响应失败测试**

创建 `SystemAuditEventCatalogTest`，至少锁定完整数量、顺序、唯一性和未知事件失败：

```java
@Test
void options_shouldExposeCompleteBusinessOrder() {
    List<SystemAuditEventCatalog.EventDefinition> options = SystemAuditEventCatalog.options();

    assertEquals(17, options.size());
    assertEquals(SystemAuditEventTypes.LOGIN_SUCCEEDED, options.get(0).value());
    assertEquals("登录成功", options.get(0).label());
    assertEquals(SystemAuditEventTypes.AUDIT_CLEARED, options.get(16).value());
    assertEquals(17, options.stream().map(SystemAuditEventCatalog.EventDefinition::value).distinct().count());
}

@Test
void labelOf_shouldRejectUnregisteredEvent() {
    IllegalStateException error = assertThrows(IllegalStateException.class,
            () -> SystemAuditEventCatalog.labelOf("UNKNOWN_EVENT"));

    assertEquals("系统审计包含未登记事件类型：UNKNOWN_EVENT", error.getMessage());
}
```

在 `SystemAuditServiceImplTest` 增加：

```java
@Test
void page_shouldReturnCatalogEventName() {
    SystemOperationAuditDO audit = new SystemOperationAuditDO();
    audit.setId(9L);
    audit.setEventType(SystemAuditEventTypes.PASSWORD_CHANGED);
    Page<SystemOperationAuditDO> page = new Page<>(1, 20);
    page.setRecords(List.of(audit));
    page.setTotal(1);
    when(repository.page(any())).thenReturn(page);

    SystemAuditRespVO response = auditService.page(new SystemAuditPageReqVO()).getList().get(0);

    assertEquals("修改密码", response.getEventName());
}

@Test
void record_shouldRejectUnregisteredEventBeforeInsert() {
    SystemAuditCommand command = new SystemAuditCommand();
    command.setEventType("UNKNOWN_EVENT");

    assertThrows(IllegalStateException.class, () -> auditService.record(command));
    verify(repository, never()).insert(any());
}
```

- [ ] **Step 2: 运行审计服务测试确认 RED**

Run with a 60-second hard timeout:

```bash
./mvnw -pl ai-gateway-modules/ai-gateway-system/ai-gateway-system-service -am -Dtest=SystemAuditEventCatalogTest,SystemAuditServiceImplTest -Dsurefire.failIfNoSpecifiedTests=false test
```

Expected: 目录类、`eventName` 或服务方法不存在导致失败。

- [ ] **Step 3: 创建唯一事件目录**

创建 `SystemAuditEventCatalog`，使用不可变有序列表和只读映射：

```java
public final class SystemAuditEventCatalog {
    /** 固定业务顺序的全部事件定义。 */
    private static final List<EventDefinition> OPTIONS = List.of(
            event(SystemAuditEventTypes.LOGIN_SUCCEEDED, "登录成功"),
            event(SystemAuditEventTypes.LOGIN_FAILED, "登录失败"),
            event(SystemAuditEventTypes.LOGOUT, "主动退出"),
            event(SystemAuditEventTypes.FORCED_LOGOUT, "强制下线"),
            event(SystemAuditEventTypes.PASSWORD_CHANGED, "修改密码"),
            event(SystemAuditEventTypes.USER_CREATED, "创建用户"),
            event(SystemAuditEventTypes.USER_UPDATED, "更新用户资料"),
            event(SystemAuditEventTypes.USER_STATUS_CHANGED, "用户状态变化"),
            event(SystemAuditEventTypes.USER_PASSWORD_RESET, "重置用户密码"),
            event(SystemAuditEventTypes.USER_ROLES_CHANGED, "用户角色变化"),
            event(SystemAuditEventTypes.ROLE_CREATED, "创建角色"),
            event(SystemAuditEventTypes.ROLE_UPDATED, "更新角色"),
            event(SystemAuditEventTypes.ROLE_STATUS_CHANGED, "角色状态变化"),
            event(SystemAuditEventTypes.ROLE_DELETED, "删除角色"),
            event(SystemAuditEventTypes.ROLE_PERMISSIONS_CHANGED, "角色权限变化"),
            event(SystemAuditEventTypes.SUPER_ADMIN_CHANGED, "超级管理员变化"),
            event(SystemAuditEventTypes.AUDIT_CLEARED, "清空系统审计"));
    /** 按稳定值读取定义，未知事件必须失败。 */
    private static final Map<String, EventDefinition> BY_VALUE = OPTIONS.stream()
            .collect(Collectors.toUnmodifiableMap(EventDefinition::value, Function.identity()));

    /** 返回不可变事件选项目录。 */
    public static List<EventDefinition> options() {
        return OPTIONS;
    }

    /** 读取固定中文名称。 */
    public static String labelOf(String value) {
        EventDefinition definition = BY_VALUE.get(value);
        if (definition == null) {
            throw new IllegalStateException("系统审计包含未登记事件类型：" + value);
        }
        return definition.label();
    }

    /** 创建单条事件定义。 */
    private static EventDefinition event(String value, String label) {
        return new EventDefinition(value, label);
    }

    /** 事件稳定值与中文名称。 */
    public record EventDefinition(String value, String label) {}

    /** 常量目录不允许实例化。 */
    private SystemAuditEventCatalog() {}
}
```

- [ ] **Step 4: 增加事件选项 VO、接口和 eventName**

`SystemAuditEventOptionRespVO`：

```java
@Data
public class SystemAuditEventOptionRespVO {
    /** 稳定事件值。 */
    private String value;
    /** 中文事件名称。 */
    private String label;
}
```

`SystemAuditRespVO` 增加：

```java
/** 事件中文名称。 */
private String eventName;
```

`SystemAuditService` 增加：

```java
/** 查询完整事件选项目录。 */
List<SystemAuditEventOptionRespVO> listEventOptions();
```

`SystemAuditServiceImpl`：

```java
@Override
public List<SystemAuditEventOptionRespVO> listEventOptions() {
    return SystemAuditEventCatalog.options().stream().map(definition -> {
        SystemAuditEventOptionRespVO response = new SystemAuditEventOptionRespVO();
        response.setValue(definition.value());
        response.setLabel(definition.label());
        return response;
    }).toList();
}
```

在 `record` 调用仓库前执行：

```java
SystemAuditEventCatalog.labelOf(command.getEventType());
```

在 `toResponse` 设置：

```java
response.setEventName(SystemAuditEventCatalog.labelOf(audit.getEventType()));
```

`AdminSystemAuditController` 增加：

```java
/** 查询全部稳定事件选项。 */
@GetMapping("/event-options")
@SaCheckPermission(SYSTEM_AUDIT_READ)
public CommonResult<List<SystemAuditEventOptionRespVO>> eventOptions() {
    return CommonResult.success(auditService.listEventOptions());
}
```

- [ ] **Step 5: 运行测试确认 GREEN**

重新运行 Step 2 命令。

Expected: 事件目录和审计服务测试全部通过。

- [ ] **Step 6: 提交后端事件目录变更**

```bash
git add ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/audit ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/test/java/com/ai/gateway/module/system/audit
git commit -m "统一系统审计事件目录"
```

---

### Task 3: 实现最小权限用户选项分页接口

**Repository:** `/Users/xiaou/code/u-tools-gateway/application`

**Files:**
- Create: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/controller/admin/vo/SystemUserOptionPageReqVO.java`
- Create: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/controller/admin/vo/SystemUserOptionRespVO.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/service/SystemUserService.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/service/SystemUserServiceImpl.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/service/SystemUserManagementRepository.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user/controller/admin/AdminSystemUserController.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/test/java/com/ai/gateway/module/system/user/service/SystemUserServiceImplTest.java`
- Modify: `ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/test/java/com/ai/gateway/module/system/user/service/SystemUserManagementRepositoryTest.java`

**Interfaces:**
- Produces: `SystemUserService.pageUserOptions(SystemUserOptionPageReqVO)`
- Produces: `GET /admin/system/users/options`
- Consumes: `SystemPermissionCodes.SYSTEM_USER_READ_OPTIONS`

- [ ] **Step 1: 写服务与仓库失败测试**

在 `SystemUserServiceImplTest` 增加：

```java
@Test
void pageUserOptions_shouldReturnOnlySelectionFields() {
    SystemUserDO user = user(8L, false, 2);
    user.setUsername("member");
    user.setDisplayName("成员");
    Page<SystemUserDO> page = new Page<>(1, 20);
    page.setRecords(List.of(user));
    page.setTotal(1);
    SystemUserOptionPageReqVO req = new SystemUserOptionPageReqVO();
    req.setPageNo(1);
    req.setPageSize(20);
    when(repository.pageUserOptions(req)).thenReturn(page);

    SystemUserOptionRespVO option = userService.pageUserOptions(req).getList().get(0);

    assertEquals(8L, option.getId());
    assertEquals("member", option.getUsername());
    assertEquals("成员", option.getDisplayName());
    verify(repository, never()).findRoleIds(any());
}
```

在 `SystemUserManagementRepositoryTest` 增加包含启用与禁用用户、关键词匹配、创建时间和 ID 倒序的集成断言。至少插入：

```java
user("alpha", "甲", true, LocalDateTime.of(2026, 7, 16, 10, 0), 1L);
user("beta", "成员乙", false, LocalDateTime.of(2026, 7, 16, 11, 0), 2L);
```

并断言关键词“成员”返回禁用用户 `beta`，无关键词分页时 `beta` 位于 `alpha` 之前。

- [ ] **Step 2: 运行用户服务测试确认 RED**

Run with a 60-second hard timeout:

```bash
./mvnw -pl ai-gateway-modules/ai-gateway-system/ai-gateway-system-service -am -Dtest=SystemUserServiceImplTest,SystemUserManagementRepositoryTest -Dsurefire.failIfNoSpecifiedTests=false test
```

Expected: 用户选项请求、响应或服务方法不存在导致失败。

- [ ] **Step 3: 新增精简请求和响应 VO**

`SystemUserOptionPageReqVO`：

```java
@Data
@EqualsAndHashCode(callSuper = true)
public class SystemUserOptionPageReqVO extends PageParam {
    /** 同时匹配用户名或展示名称。 */
    private String keyword;
}
```

`SystemUserOptionRespVO`：

```java
@Data
public class SystemUserOptionRespVO {
    /** 用户主键。 */
    private Long id;
    /** 稳定用户名。 */
    private String username;
    /** 用户展示名称。 */
    private String displayName;
}
```

- [ ] **Step 4: 实现仓库、服务和 Controller**

仓库增加独立查询，禁止复用带启用状态语义的管理分页请求：

```java
/** 分页读取用于受控下拉的全部用户。 */
public Page<SystemUserDO> pageUserOptions(SystemUserOptionPageReqVO req) {
    LambdaQueryWrapper<SystemUserDO> query = new LambdaQueryWrapper<SystemUserDO>()
            .and(req.getKeyword() != null && !req.getKeyword().isBlank(), wrapper -> wrapper
                    .like(SystemUserDO::getUsername, req.getKeyword())
                    .or().like(SystemUserDO::getDisplayName, req.getKeyword()))
            .orderByDesc(SystemUserDO::getCreateTime)
            .orderByDesc(SystemUserDO::getId);
    return userMapper.selectPage(new Page<>(req.getPageNo(), req.getPageSize()), query);
}
```

服务接口和实现：

```java
/** 分页读取精简用户选项。 */
PageResult<SystemUserOptionRespVO> pageUserOptions(SystemUserOptionPageReqVO req);
```

```java
@Override
public PageResult<SystemUserOptionRespVO> pageUserOptions(SystemUserOptionPageReqVO req) {
    Page<SystemUserDO> page = repository.pageUserOptions(req);
    return new PageResult<>(page.getRecords().stream().map(this::toOptionResponse).toList(), page.getTotal());
}

/** 转换不包含管理字段的用户选项。 */
private SystemUserOptionRespVO toOptionResponse(SystemUserDO user) {
    SystemUserOptionRespVO response = new SystemUserOptionRespVO();
    response.setId(user.getId());
    response.setUsername(user.getUsername());
    response.setDisplayName(user.getDisplayName());
    return response;
}
```

Controller 增加：

```java
/** 分页查询精简用户选项。 */
@GetMapping("/options")
@SaCheckPermission(SYSTEM_USER_READ_OPTIONS)
public CommonResult<PageResult<SystemUserOptionRespVO>> options(
        @Valid SystemUserOptionPageReqVO req) {
    return CommonResult.success(userService.pageUserOptions(req));
}
```

- [ ] **Step 5: 运行测试确认 GREEN**

重新运行 Step 2 命令。

Expected: 用户服务和仓库测试通过。

- [ ] **Step 6: 提交用户选项接口**

```bash
git add ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/main/java/com/ai/gateway/module/system/user ai-gateway-modules/ai-gateway-system/ai-gateway-system-service/src/test/java/com/ai/gateway/module/system/user
git commit -m "增加用户下拉选项接口"
```

---

### Task 4: 补齐后端 HTTP 权限与契约验收

**Repository:** `/Users/xiaou/code/u-tools-gateway/application`

**Files:**
- Modify: `ai-gateway-application/src/test/java/com/ai/gateway/integration/SystemIdentityHttpAcceptanceTest.java`

**Interfaces:**
- Consumes: `GET /admin/system/audit-logs/event-options`
- Consumes: `GET /admin/system/users/options`
- Verifies: `auditor` 默认拥有两个读取入口，普通无权限用户被拒绝

- [ ] **Step 1: 增加 HTTP 验收场景**

在现有身份验收流程中增加：

```java
Long auditorRoleId = jdbc.queryForObject(
        "SELECT id FROM system_role WHERE normalized_code = 'auditor'", Long.class);
CreatedUser auditorUser = createUser(admin.token(),
        new UserCreateFixture("acceptance.auditor", "验收审计员", List.of(auditorRoleId)));
Session auditor = login("acceptance.auditor", auditorUser.temporaryPassword(), true);
changePassword(auditor.token(), auditorUser.temporaryPassword(), "Auditor#9264");

JsonNode eventOptions = assertBusinessCode(
        get("/admin/system/audit-logs/event-options"), auditor.token(), 0);
assertTrue(eventOptions.toString().contains("PASSWORD_CHANGED"));
assertTrue(eventOptions.toString().contains("修改密码"));

JsonNode userOptions = assertBusinessCode(
        get("/admin/system/users/options?pageNo=1&pageSize=20&keyword=acceptance"),
        auditor.token(), 0);
JsonNode firstOption = userOptions.path("list").get(0);
assertNotNull(firstOption);
assertEquals(3, firstOption.size());
assertTrue(firstOption.has("id"));
assertTrue(firstOption.has("username"));
assertTrue(firstOption.has("displayName"));

assertBusinessCode(get("/admin/system/users/options?pageNo=1&pageSize=20"),
        ordinary.token(), 403);
assertBusinessCode(get("/admin/system/audit-logs/event-options"), ordinary.token(), 403);
```

把现有固定 `createUser(String token)` 抽成委托，并新增不超过三个位置参数的请求对象，避免为了审计员夹具复制 HTTP 逻辑：

```java
private CreatedUser createUser(String token) throws Exception {
    return createUser(token, new UserCreateFixture(USERNAME, "验收普通用户", List.of()));
}

private CreatedUser createUser(String token, UserCreateFixture fixture) throws Exception {
    JsonNode data = assertBusinessCode(post("/admin/system/users/create")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json(Map.of("username", fixture.username(), "displayName", fixture.displayName(),
                    "enabled", true, "roleIds", fixture.roleIds()))), token, 0);
    return new CreatedUser(data.path("id").asLong(), data.path("temporaryPassword").asText());
}

private record UserCreateFixture(String username, String displayName, List<Long> roleIds) {}
```

同时在审计分页断言中验证：

```java
assertTrue(records.stream().allMatch(record -> record.get("eventName") != null));
```

- [ ] **Step 2: 运行 HTTP 验收确认 GREEN**

Task 1-3 已提供实现，因此本任务直接验证集成结果：

```bash
./mvnw -pl ai-gateway-application -am -Dtest=SystemIdentityHttpAcceptanceTest -Dsurefire.failIfNoSpecifiedTests=false test
```

Expected: 验收测试通过；若权限迁移、路由前缀或响应字段不一致，测试必须失败并修正实现。

- [ ] **Step 3: 提交后端验收测试**

```bash
git add ai-gateway-application/src/test/java/com/ai/gateway/integration/SystemIdentityHttpAcceptanceTest.java
git commit -m "补充审计筛选接口验收"
```

---

### Task 5: 增加前端权限、类型与 API 契约

**Repository:** `/Users/xiaou/code/u-tools-gateway/frontend`

**Files:**
- Modify: `src/features/auth/permissions.ts`
- Modify: `src/features/system-access/types.ts`
- Modify: `src/features/system-access/api/systemAudit.ts`
- Modify: `src/features/system-access/api/users.ts`
- Modify: `src/features/system-access/api/systemAccess.test.ts`

**Interfaces:**
- Produces: `PERMISSIONS.SYSTEM_USER_READ_OPTIONS`
- Produces: `SystemAuditEventOption`
- Produces: `SystemUserOption`、`SystemUserOptionPageRequest`
- Produces: `listSystemAuditEventOptions()`、`pageUserOptions(request)`
- Extends: `SystemAuditLog.eventName`

- [ ] **Step 1: 写 API 契约失败测试**

更新导入并在 `systemAccess.test.ts` 增加：

```tsx
void listSystemAuditEventOptions()
void pageUserOptions({ pageNo: 2, pageSize: 20, keyword: '成员' })

expect(apiGet).toHaveBeenCalledWith('/admin/system/audit-logs/event-options')
expect(apiGet).toHaveBeenCalledWith('/admin/system/users/options', {
  pageNo: 2,
  pageSize: 20,
  keyword: '成员',
})
```

- [ ] **Step 2: 运行 API 契约测试确认 RED**

```bash
pnpm exec vitest run src/features/system-access/api/systemAccess.test.ts
```

Expected: 新 API 函数或类型不存在导致失败。

- [ ] **Step 3: 增加权限与类型**

`permissions.ts`：

```tsx
/** 读取用户下拉选项。 */
SYSTEM_USER_READ_OPTIONS: 'system:user:read-options',
```

`types.ts`：

```tsx
/** 系统审计事件选项。 */
export type SystemAuditEventOption = {
  /** 稳定事件值。 */
  value: string
  /** 中文事件名称。 */
  label: string
}

/** 精简用户选项。 */
export type SystemUserOption = {
  /** 用户主键。 */
  id: number
  /** 稳定用户名。 */
  username: string
  /** 用户显示名称。 */
  displayName: string
}

/** 用户选项分页请求。 */
export type SystemUserOptionPageRequest = PageParam & {
  /** 用户名或显示名称关键字。 */
  keyword?: string
}
```

在 `SystemAuditLog` 的 `eventType` 后增加：

```tsx
/** 后端事件目录提供的中文名称。 */
eventName: string
```

- [ ] **Step 4: 增加 API 函数**

`systemAudit.ts`：

```tsx
/** 查询完整系统审计事件目录。 */
export function listSystemAuditEventOptions(): Promise<SystemAuditEventOption[]> {
  return apiGet(`${SYSTEM_AUDIT_API_PREFIX}/event-options`)
}
```

`users.ts`：

```tsx
/** 分页查询精简用户选项。 */
export function pageUserOptions(
  request: SystemUserOptionPageRequest,
): Promise<PageResult<SystemUserOption>> {
  return apiGet(`${USER_API_PREFIX}/options`, request)
}
```

- [ ] **Step 5: 运行测试确认 GREEN**

重新运行 Step 2 命令。

Expected: API 契约测试通过。

- [ ] **Step 6: 提交前端契约变更**

```bash
git add src/features/auth/permissions.ts src/features/system-access/types.ts src/features/system-access/api/systemAudit.ts src/features/system-access/api/users.ts src/features/system-access/api/systemAccess.test.ts
git commit -m "增加审计筛选接口契约"
```

---

### Task 6: 改造事件下拉、事件展示和重置行为

**Repository:** `/Users/xiaou/code/u-tools-gateway/frontend`

**Files:**
- Modify: `src/pages/console/system-audit/SystemAuditPage.test.tsx`
- Modify: `src/pages/console/system-audit/SystemAuditPage.tsx`
- Modify: `src/pages/console/system-audit/components/SystemAuditFilters.tsx`
- Modify: `src/pages/console/system-audit/components/SystemAuditTable.tsx`
- Modify: `src/pages/console/system-audit/components/SystemAuditDetailDrawer.tsx`

**Interfaces:**
- Consumes: `listSystemAuditEventOptions()`
- Consumes: `SystemAuditLog.eventName`
- Produces: `SystemAuditFiltersProps.eventOptions`
- Produces: `SystemAuditFiltersProps.onReset`

- [ ] **Step 1: 更新页面夹具并写失败测试**

给 `auditLog()` 增加：

```tsx
eventName: '创建用户',
```

mock `listSystemAuditEventOptions`，默认返回：

```tsx
[
  { value: 'USER_CREATED', label: '创建用户' },
  { value: 'PASSWORD_CHANGED', label: '修改密码' },
]
```

新增或改写测试，锁定：

```tsx
await actor.click(screen.getByRole('combobox', { name: '事件类型' }))
expect(await screen.findByRole('option', { name: '修改密码' })).toBeInTheDocument()
expect(screen.queryByLabelText('目标类型')).not.toBeInTheDocument()
expect(screen.queryByLabelText('目标 ID')).not.toBeInTheDocument()
```

选择事件后点击查询：

```tsx
await actor.click(screen.getByRole('combobox', { name: '事件类型' }))
await actor.click(await screen.findByRole('option', { name: '创建用户' }))
await actor.click(screen.getByRole('button', { name: '查询' }))
await waitFor(() => expect(mockedPageLogs).toHaveBeenLastCalledWith({
  pageNo: 1,
  pageSize: 20,
  eventType: 'USER_CREATED',
}))
```

重置测试：先选择事件和结果状态，再点击“重置”，断言最后请求为：

```tsx
{ pageNo: 1, pageSize: 20 }
```

事件目录失败测试 mock `toast.error`，断言审计分页仍加载且页面没有局部重试入口：

```tsx
mockedListEventOptions.mockRejectedValueOnce(new Error('事件目录加载失败'))
render(<SystemAuditPage />)
await waitFor(() => expect(toast.error).toHaveBeenCalledWith('事件目录加载失败'))
expect(await screen.findByText('新成员')).toBeInTheDocument()
expect(screen.queryByRole('button', { name: '重新加载' })).not.toBeInTheDocument()
```

非 `Error` 事件目录拒绝继续断言现有边界：

```tsx
mockedListEventOptions.mockRejectedValueOnce('invalid rejection')
render(<ExpectedErrorBoundary><SystemAuditPage /></ExpectedErrorBoundary>)
expect(await screen.findByText('TypeError:系统审计 API 边界收到非 Error 异常')).toBeInTheDocument()
```

- [ ] **Step 2: 运行页面测试确认 RED**

```bash
pnpm exec vitest run src/pages/console/system-audit/SystemAuditPage.test.tsx
```

Expected: 事件下拉、`eventName` 或重置行为不存在导致失败。

- [ ] **Step 3: 页面加载事件目录并处理失败**

在 `useSystemAuditPage` 增加：

```tsx
const [eventOptions, setEventOptions] = useState<SystemAuditEventOption[]>([])
```

页面挂载时加载：

```tsx
useEffect(() => {
  void listSystemAuditEventOptions()
    .then(setEventOptions)
    .catch((reason: unknown) => {
      const message = apiErrorMessage(reason)
      if (message !== null) toast.error(message)
    })
}, [apiErrorMessage])
```

把 `eventOptions` 返回给页面并传给 `SystemAuditFilters`。

- [ ] **Step 4: 改造筛选器**

属性改为：

```tsx
export type SystemAuditFiltersProps = {
  /** 后端稳定事件选项。 */
  eventOptions: SystemAuditEventOption[]
  /** 提交组合筛选。 */
  onSubmit: (filters: SystemAuditFiltersValue) => void
  /** 重置后立即查询全部记录。 */
  onReset: () => void
}
```

本任务暂时保留现有操作者 ID 输入框，Task 7 再整体替换为受权限控制的操作者下拉。删除 `targetType`、`targetId` 状态与 JSX。事件字段改为：

```tsx
<Field>
  <FieldLabel htmlFor="audit-event-type">事件类型</FieldLabel>
  <Select value={eventType} onValueChange={setEventType}>
    <SelectTrigger id="audit-event-type" aria-label="事件类型">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        <SelectItem value="all">全部事件</SelectItem>
        {eventOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
        ))}
      </SelectGroup>
    </SelectContent>
  </Select>
</Field>
```

提交时：

```tsx
if (eventType !== 'all') filters.eventType = eventType
```

重置函数必须同步清空表单并立即通知页面：

```tsx
const reset = () => {
  setStartTime('')
  setEndTime('')
  setOperatorUserId('')
  setEventType('all')
  setResultStatus('all')
  onReset()
}
```

- [ ] **Step 5: 使用 eventName 展示并删除前端目录**

`SystemAuditTable` 删除 `EVENT_LABELS` 和 `eventLabel`，事件单元格改为：

```tsx
<TableCell><span className="font-medium">{log.eventName}</span></TableCell>
```

`SystemAuditDetailDrawer` 的事件类型区域展示中文名和稳定值：

```tsx
<dt className="text-muted-foreground">事件类型</dt>
<dd>{log.eventName}（{log.eventType}）</dd>
```

- [ ] **Step 6: 运行页面测试确认 GREEN**

重新运行 Step 2 命令。

Expected: 页面测试通过。

- [ ] **Step 7: 提交事件筛选与展示变更**

```bash
git add src/pages/console/system-audit
git commit -m "改造系统审计事件筛选"
```

---

### Task 7: 实现可搜索分页操作者下拉

**Repository:** `/Users/xiaou/code/u-tools-gateway/frontend`

**Files:**
- Create: `src/shared/components/ui/popover.tsx`
- Create: `src/pages/console/system-audit/components/SystemAuditOperatorSelect.tsx`
- Create: `src/pages/console/system-audit/components/SystemAuditOperatorSelect.test.tsx`
- Modify: `src/pages/console/system-audit/components/SystemAuditFilters.tsx`
- Modify: `src/pages/console/system-audit/SystemAuditPage.tsx`
- Modify: `src/pages/console/system-audit/SystemAuditPage.test.tsx`

**Interfaces:**
- Consumes: `pageUserOptions({ pageNo, pageSize: 20, keyword })`
- Consumes: `PERMISSIONS.SYSTEM_USER_READ_OPTIONS`
- Produces: `SystemAuditOperatorSelectProps.value: SystemUserOption | null`
- Produces: `onValueChange(option: SystemUserOption | null)`
- Produces: `onContractError(error: TypeError)`

- [ ] **Step 1: 添加 Popover 基础原语**

使用项目 shadcn 配置生成 Popover：

```bash
pnpm dlx shadcn@latest add popover
```

确认生成路径为 `src/shared/components/ui/popover.tsx`，注释改为中文且不得修改现有主题令牌。

- [ ] **Step 2: 写操作者下拉失败测试**

在 `SystemAuditOperatorSelect.test.tsx` mock `pageUserOptions`，使用 fake timers 锁定：

```tsx
it('首次打开才加载首20条', async () => {
  render(<SystemAuditOperatorSelect
    value={null}
    resetVersion={0}
    onValueChange={vi.fn()}
    onContractError={vi.fn()}
  />)
  expect(mockedPageUserOptions).not.toHaveBeenCalled()
  await actor.click(screen.getByRole('combobox', { name: '操作者' }))
  await waitFor(() => expect(mockedPageUserOptions).toHaveBeenCalledWith({ pageNo: 1, pageSize: 20 }))
})
```

搜索测试：

```tsx
await actor.type(screen.getByPlaceholderText('搜索用户名或显示名称'), '成员')
await vi.advanceTimersByTimeAsync(299)
expect(mockedPageUserOptions).not.toHaveBeenCalledWith(expect.objectContaining({ keyword: '成员' }))
await vi.advanceTimersByTimeAsync(1)
await waitFor(() => expect(mockedPageUserOptions).toHaveBeenCalledWith({
  pageNo: 1,
  pageSize: 20,
  keyword: '成员',
}))
```

首屏响应后必须断言用户可见格式：

```tsx
expect(await screen.findByText('admin（管理员）')).toBeInTheDocument()
```

还要覆盖：

- 后到的旧关键词响应不覆盖新关键词结果。
- 滚动到底部请求下一页。
- 重复用户 ID 只保留一项。
- 累计数量达到 `total` 后不再请求。
- 分页失败显示 `toast.error`，保留已加载项，再次打开重试失败页。
- 非 `Error` 拒绝调用 `onContractError(new TypeError('用户选项 API 边界收到非 Error 异常'))`。

- [ ] **Step 3: 运行组件测试确认 RED**

```bash
pnpm exec vitest run src/pages/console/system-audit/components/SystemAuditOperatorSelect.test.tsx
```

Expected: 组件不存在导致失败。

- [ ] **Step 4: 实现操作者下拉状态机**

组件常量：

```tsx
const OPTION_PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300
const LOAD_MORE_THRESHOLD_PX = 24
```

属性：

```tsx
export type SystemAuditOperatorSelectProps = {
  /** 当前选中的完整用户选项。 */
  value: SystemUserOption | null
  /** 父筛选器重置版本，每次递增都清空当前搜索状态。 */
  resetVersion: number
  /** 选择全部或具体用户。 */
  onValueChange: (value: SystemUserOption | null) => void
  /** API 违反 Error 契约时交给页面错误边界。 */
  onContractError: (error: TypeError) => void
}
```

状态必须包含：

```tsx
const [open, setOpen] = useState(false)
const [keyword, setKeyword] = useState('')
const [debouncedKeyword, setDebouncedKeyword] = useState('')
const [options, setOptions] = useState<SystemUserOption[]>([])
const [total, setTotal] = useState(0)
const [nextPage, setNextPage] = useState(1)
const [loading, setLoading] = useState(false)
const [failedPage, setFailedPage] = useState<number | null>(null)
const requestSequence = useRef(0)
const optionsRef = useRef<SystemUserOption[]>([])
const defaultCacheRef = useRef<{
  options: SystemUserOption[]
  total: number
  nextPage: number
} | null>(null)
```

防抖：

```tsx
useEffect(() => {
  const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), SEARCH_DEBOUNCE_MS)
  return () => window.clearTimeout(timer)
}, [keyword])
```

搜索输入变化时必须立即使正在进行的旧请求失效，不能等 300ms 后的新请求开始：

```tsx
const changeKeyword = (value: string) => {
  requestSequence.current += 1
  setKeyword(value)
}
```

加载函数必须遵循以下完整状态转换：

```tsx
const loadPage = useCallback(async (pageNo: number, query: string, replace: boolean) => {
  const sequence = ++requestSequence.current
  setLoading(true)
  try {
    const page = await pageUserOptions({
      pageNo,
      pageSize: OPTION_PAGE_SIZE,
      ...(query ? { keyword: query } : {}),
    })
    if (sequence !== requestSequence.current) return
    const existingCount = replace ? 0 : optionsRef.current.length
    if (page.list.length === 0 && existingCount < page.total) {
      throw new Error('用户选项分页总数与列表数据不一致')
    }
    const merged = mergeUserOptions(replace ? [] : optionsRef.current, page.list)
    optionsRef.current = merged
    setOptions(merged)
    setTotal(page.total)
    setNextPage(pageNo + 1)
    setFailedPage(null)
    if (!query) {
      defaultCacheRef.current = { options: merged, total: page.total, nextPage: pageNo + 1 }
    }
  } catch (reason) {
    if (sequence !== requestSequence.current) return
    setFailedPage(pageNo)
    if (reason instanceof Error) toast.error(reason.message)
    else onContractError(new TypeError('用户选项 API 边界收到非 Error 异常'))
  } finally {
    if (sequence === requestSequence.current) setLoading(false)
  }
}, [onContractError])
```

`mergeUserOptions` 使用 `Map<number, SystemUserOption>` 按首次出现顺序去重。`debouncedKeyword` 变化且弹层打开时，先同步清空 `optionsRef/options/total/nextPage/failedPage`，再以 `replace=true` 加载第 1 页；首次打开且没有缓存时加载第 1 页；重新打开且存在 `failedPage` 时优先重试该页。三个入口必须由独立 `useEffect` 或单一无歧义的 `open` 状态处理函数驱动，且每次状态变化只发起一个请求。滚动处理：

```tsx
const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
  const element = event.currentTarget
  const reachesBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= LOAD_MORE_THRESHOLD_PX
  if (!reachesBottom || loading || options.length >= total || failedPage !== null) return
  void loadPage(nextPage, debouncedKeyword, false)
}
```

弹层内容包含搜索框、可滚动选项列表和加载文案；触发按钮 `role="combobox"`、`aria-label="操作者"`。选项格式固定为：

```tsx
`${option.username}（${option.displayName}）`
```

- [ ] **Step 5: 接入筛选器和权限控制**

`SystemAuditFilters` 删除原有操作者 ID 字符串状态，改用完整 `SystemUserOption | null` 保存选择，并新增 `showOperator` 属性。提交时：

```tsx
if (operator) filters.operatorUserId = operator.id
```

重置时由父组件执行 `setOperator(null)` 并递增 `resetVersion`。操作者组件收到新版本后清空搜索词，若存在无关键词缓存则恢复缓存，否则回到空列表；子组件不得再次调用 `onValueChange`：

```tsx
setKeyword('')
setDebouncedKeyword('')
const cached = defaultCacheRef.current
optionsRef.current = cached?.options ?? []
setOptions(optionsRef.current)
setTotal(cached?.total ?? 0)
setNextPage(cached?.nextPage ?? 1)
setFailedPage(null)
```

`SystemAuditPage` 计算：

```tsx
const canReadUserOptions = auth.hasPermission(PERMISSIONS.SYSTEM_USER_READ_OPTIONS)
```

只有 `canReadUserOptions` 为真时传入并渲染操作者下拉。把非 Error 契约错误写入现有 `boundaryError`。

页面测试增加：

```tsx
expect(screen.queryByRole('combobox', { name: '操作者' })).not.toBeInTheDocument()
expect(mockedPageUserOptions).not.toHaveBeenCalled()
```

用于没有新权限的身份；有权限时断言打开后才请求。

- [ ] **Step 6: 运行组件与页面测试确认 GREEN**

```bash
pnpm exec vitest run src/pages/console/system-audit/components/SystemAuditOperatorSelect.test.tsx src/pages/console/system-audit/SystemAuditPage.test.tsx
```

Expected: 两个测试文件全部通过。

- [ ] **Step 7: 提交操作者下拉变更**

```bash
git add src/shared/components/ui/popover.tsx src/pages/console/system-audit src/pages/console/system-audit/components/SystemAuditOperatorSelect.test.tsx
git commit -m "增加审计操作者分页下拉"
```

---

### Task 8: 完整验证与浏览器验收

**Repositories:**
- `/Users/xiaou/code/u-tools-gateway/application`
- `/Users/xiaou/code/u-tools-gateway/frontend`

**Files:**
- Verify only; do not create fallback code or unrelated refactors.

**Interfaces:**
- Verifies all contracts produced by Tasks 1-7.

- [ ] **Step 1: 运行后端完整测试**

From `application/`, with a 60-second hard timeout:

```bash
./mvnw test
```

Expected: 全部 Maven 模块测试通过，0 failures，0 errors。

- [ ] **Step 2: 运行前端完整检查**

From `frontend/`:

```bash
pnpm test --run
pnpm lint
pnpm build
git diff --check
```

Expected: 全量测试、Oxlint、TypeScript 和 Vite 构建成功；既有警告如实记录。

- [ ] **Step 3: 检查两个仓库差异与提交边界**

```bash
git -C /Users/xiaou/code/u-tools-gateway/application status --short --branch
git -C /Users/xiaou/code/u-tools-gateway/frontend status --short --branch
```

Expected: 两个仓库均无未提交业务改动；计划文档自身按执行策略单独提交或明确保留。

- [ ] **Step 4: Chrome 桌面验收**

打开 `http://localhost:5173/console/system-audit`，验证：

- 事件下拉进入页面后包含全部 17 个中文事件。
- 事件选中后点击查询，网络请求提交英文稳定值。
- 操作者下拉首次打开才请求 20 条。
- 搜索用户名或显示名称后 300ms 请求后端。
- 滚动到底部加载下一页，选项显示 `username（displayName）`。
- 页面没有目标类型和目标 ID。
- 重置立即回到第 1 页并清空查询条件。
- 控制台没有新增错误。

- [ ] **Step 5: Chrome 权限与移动视口验收**

- 使用没有 `system:user:read-options` 的自定义角色，确认操作者筛选完全隐藏。
- 在移动视口下确认筛选区不重叠、不横向溢出，事件和操作者弹层可操作。
- 模拟下拉接口失败时只出现顶部 Toast，页面布局不变化且没有重试按钮。

- [ ] **Step 6: 按 finishing-a-development-branch 流程交付**

分别在 `application/` 和 `frontend/` 检查分支状态，向用户提供保留分支、推送 PR、合并或丢弃选项；未经用户选择不得推送、合并或删除分支。
