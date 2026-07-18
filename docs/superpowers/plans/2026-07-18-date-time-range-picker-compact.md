# 日期时间范围选择器紧凑化实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 缩小公共日期时间范围选择器的桌面弹层，并修复点击确定或取消后焦点恢复导致弹层立即重开的缺陷。

**Architecture:** 保持现有受控值与事务式草稿模型不变，在组件根部增加仅覆盖同步焦点恢复期间的状态保护；紧凑样式通过 Popover、Button、Field 和 Calendar 的局部属性组合完成，不修改全局基础组件。

**Tech Stack:** React 19、TypeScript、Radix Popover、shadcn/ui radix-nova、React DayPicker、Tailwind CSS v4、Vitest、React Testing Library。

## Global Constraints

- 桌面端继续显示双月，窄屏继续显示单月。
- 不改变 `DateTimeRangePickerProps`、日期格式、开放区间和页面请求参数。
- 使用现有 shadcn 语义颜色和组件变体，不增加依赖或全局样式。
- 点击确定、取消或 Escape 后可恢复焦点，但不得因此重新打开弹层。
- 点击弹层外部转移到其他控件时继续不抢回焦点。

---

### Task 1: 修复关闭后重复打开

**Files:**
- Modify: `src/shared/components/ui/date-time-range-picker.tsx`
- Test: `src/shared/components/ui/date-time-range-picker.test.tsx`

**Interfaces:**
- Consumes: `DateTimeRangePickerProps`、Radix `onCloseAutoFocus`。
- Produces: 保持原公开契约不变的关闭行为；程序性焦点恢复不触发 `openEditor`。

- [ ] **Step 1: 写入失败回归测试**

在现有“每次确定只提交一次”用例中增加弹层关闭断言，并在取消用例中增加相同断言：

```tsx
await user.click(screen.getByRole('button', { name: '确定时间范围' }))
expect(onValueChange).toHaveBeenCalledTimes(1)
expect(screen.queryByLabelText('单次提交时间选择器')).not.toBeInTheDocument()
```

取消后继续断言输入框获得焦点，但选择器不存在；随后再次点击输入框，选择器应重新出现。

- [ ] **Step 2: 运行定向测试并确认失败**

Run: `pnpm test --run src/shared/components/ui/date-time-range-picker.test.tsx`

Expected: 当前实现因为 `onCloseAutoFocus` 聚焦输入框后触发 `onFocus`，关闭断言失败。

- [ ] **Step 3: 用同步焦点恢复状态修复根因**

在组件内部增加：

```tsx
const restoringFocus = useRef(false)
```

`openEditor` 在 `restoringFocus.current` 为真时直接返回；`onCloseAutoFocus` 只在调用 `lastTrigger.current?.focus()` 的同步期间将该引用设为真，随后立即恢复为假。这样用户之后再次主动聚焦仍能打开弹层。

- [ ] **Step 4: 运行定向测试并确认通过**

Run: `pnpm test --run src/shared/components/ui/date-time-range-picker.test.tsx`

Expected: 文件内全部测试通过，确认与取消后弹层均保持关闭。

- [ ] **Step 5: 提交缺陷修复**

```bash
git add src/shared/components/ui/date-time-range-picker.tsx \
  src/shared/components/ui/date-time-range-picker.test.tsx
git commit -m "修复日期范围确认后重复打开"
```

### Task 2: 收紧弹层布局

**Files:**
- Modify: `src/shared/components/ui/date-time-range-picker.tsx`

**Interfaces:**
- Consumes: shadcn `Button` 的 `xs` 尺寸、`Field` 的 `horizontal` 方向和 Calendar 局部 CSS 变量。
- Produces: 最大宽度约 `42rem` 的桌面双月弹层，以及不超过视口宽度的窄屏单月弹层。

- [ ] **Step 1: 收紧弹层和内容区**

将 PopoverContent 改为更窄的局部宽度和内边距：

```tsx
className="max-h-[calc(100vh-1rem)] w-[min(calc(100vw-1rem),42rem)] overflow-y-auto p-2"
```

将内容主间距改为 `gap-2`，快捷区桌面宽度改为 `lg:w-24`，快捷按钮使用 `size="xs"`。

- [ ] **Step 2: 收紧日历和时间编辑区**

Calendar 仅在该调用点覆盖局部尺寸：

```tsx
className="mx-auto p-1 [--cell-size:--spacing(6)]"
```

时间字段使用 `orientation="horizontal"`，标签与输入同一行；字段组和底部操作区使用 `gap-2`，清空、取消、确定按钮使用现有 `xs` 变体。

- [ ] **Step 3: 运行组件与完整验证**

Run:

```bash
pnpm test --run src/shared/components/ui/date-time-range-picker.test.tsx
pnpm test --run
pnpm build
pnpm lint
git diff --check
```

Expected: 25 个测试文件和现有全部测试通过；构建成功；lint 不新增 warning；diff 无空白错误。

- [ ] **Step 4: 视觉验收**

在可用登录会话下检查 `1440x900`、`1280x800` 和 `768x1024`：双月/单月切换正确，弹层不截断，快捷项、日期、时间输入和按钮不重叠，页面无横向滚动。若本地认证不可用，明确记录此项未完成，不绕过认证。

- [ ] **Step 5: 提交紧凑样式**

```bash
git add src/shared/components/ui/date-time-range-picker.tsx
git commit -m "收紧日期时间范围选择器布局"
```
