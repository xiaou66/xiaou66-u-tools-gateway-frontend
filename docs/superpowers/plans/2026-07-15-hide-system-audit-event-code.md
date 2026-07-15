# 系统审计列表隐藏事件码实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 系统审计列表的事件列仅显示中文名称，不再显示英文稳定事件码。

**Architecture:** 保留 `eventLabel(eventType)` 作为事件合法性校验和中文转换边界，只移除 `SystemAuditTable` 中渲染原始 `log.eventType` 的 `<code>` 元素。详情页、筛选条件和后端接口继续使用原始事件类型，不改变数据契约。

**Tech Stack:** React 19、TypeScript、Vitest、Testing Library、Oxlint、Vite

## Global Constraints

- 仅修改系统审计列表表格及其回归测试。
- 系统审计详情继续展示原始事件类型。
- 事件类型筛选框继续接受英文稳定值。
- 未登记事件继续由 `eventLabel` 明确抛错，不增加默认标签或静默降级。
- 新增或修改的注释使用中文。

---

### Task 1: 隐藏列表事件码

**Files:**
- Modify: `src/pages/console/system-audit/SystemAuditPage.test.tsx:104`
- Modify: `src/pages/console/system-audit/components/SystemAuditTable.tsx:30`

**Interfaces:**
- Consumes: `SystemAuditLog.eventType: string` 和现有 `eventLabel(eventType: string): string`
- Produces: 事件单元格只渲染 `eventLabel(log.eventType)` 的中文结果

- [x] **Step 1: 修改回归测试，要求列表不显示英文事件码**

将“展示用户修改密码事件”用例的断言修改为：

```tsx
expect(await screen.findByText('修改密码')).toBeInTheDocument()
expect(screen.queryByText('PASSWORD_CHANGED')).not.toBeInTheDocument()
```

- [x] **Step 2: 运行定向测试，确认当前实现失败**

Run:

```bash
pnpm exec vitest run src/pages/console/system-audit/SystemAuditPage.test.tsx
```

Expected: “展示用户修改密码事件”失败，原因是页面仍存在 `PASSWORD_CHANGED`。

- [x] **Step 3: 删除列表中的英文事件码元素**

将事件单元格从中文名称和英文事件码的两行布局：

```tsx
<TableCell>
  <div className="flex flex-col gap-1">
    <span className="font-medium">{eventLabel(log.eventType)}</span>
    <code className="text-xs text-muted-foreground">{log.eventType}</code>
  </div>
</TableCell>
```

改为仅显示中文名称：

```tsx
<TableCell>
  <span className="font-medium">{eventLabel(log.eventType)}</span>
</TableCell>
```

- [x] **Step 4: 运行定向测试，确认修改通过**

Run:

```bash
pnpm exec vitest run src/pages/console/system-audit/SystemAuditPage.test.tsx
```

Expected: 该测试文件全部通过。

- [x] **Step 5: 运行完整验证**

Run:

```bash
pnpm test --run
pnpm lint
pnpm build
git diff --check
```

Expected: 测试、静态检查、生产构建和差异检查均成功；既有警告需如实记录。

- [x] **Step 6: 在 Chrome 中验证真实页面**

刷新 `http://localhost:5173/console/system-audit`，确认事件列显示“修改密码”且页面中不再显示 `PASSWORD_CHANGED`，同时没有新增控制台错误。

- [x] **Step 7: 提交实现**

```bash
git add src/pages/console/system-audit/SystemAuditPage.test.tsx src/pages/console/system-audit/components/SystemAuditTable.tsx
git commit -m "隐藏系统审计列表事件码"
```
