# Skill Source Import Loading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 Skill Source 导入按钮增加明确加载态，并沉淀 React 版通用 loading Hook。

**Architecture:** 在 `shared/hooks` 新增纯 React Hook，页面层用 Hook 包装导入提交函数，弹窗组件只根据 `submitting` 渲染禁用态和旋转图标。错误处理、成功刷新和 toast 继续留在 `SkillsPage`，避免展示组件理解业务 API。

**Tech Stack:** Vite、React、TypeScript、Tailwind CSS、shadcn/ui、lucide-react、pnpm、Oxlint。

## Global Constraints

- 始终使用简体中文注释和提交信息。
- 本次只接入 Skill Source 导入提交流程，不迁移其他页面已有的保存、检查、准备上下文等 loading 逻辑。
- Hook 必须兼容同步函数和异步函数。
- Hook 不吞错误，调用方继续负责 `try/catch`、`toast` 和业务状态处理。
- `useSingleLoading` 在 loading 期间阻止重复执行。
- 验证命令必须在 `frontend/` 下运行：`pnpm build`、`pnpm lint`。

---

## File Structure

- Create: `src/shared/hooks/useLoading.ts`
  - 职责：提供通用 loading Hook，不依赖业务模块。
  - 导出：`useSingleLoading`、`useMultiLoading`。
- Modify: `src/pages/console/skills/SkillsPage.tsx`
  - 职责：保留 Skill Source 导入业务流程，用 `useSingleLoading` 自动维护提交态。
- Modify: `src/pages/console/skills/components/SkillSourceImportDialog.tsx`
  - 职责：根据 `submitting` 展示按钮加载态，不直接调用 API。

## Task 1: Create Shared Loading Hooks

**Files:**
- Create: `src/shared/hooks/useLoading.ts`

**Interfaces:**
- Produces: `useSingleLoading<TArgs extends unknown[], TResult>(func: (...args: TArgs) => TResult | Promise<TResult>): [(...args: TArgs) => Promise<TResult | undefined>, boolean]`
- Produces: `useMultiLoading<TKey, TArgs extends unknown[], TResult>(func: (...args: TArgs) => TResult | Promise<TResult>, getLoadUniqueKey: (...args: TArgs) => TKey): [(...args: TArgs) => Promise<TResult>, (uniqueKey: TKey) => boolean, TKey[]]`

- [ ] **Step 1: Create the hook file**

Add `src/shared/hooks/useLoading.ts` with this complete content:

```ts
/**
 * 通用加载态 Hook。
 *
 * 该文件用于把异步动作与加载状态绑定，避免页面反复手写 setLoading 和
 * try/finally。它不理解任何业务 API，因此适合表单提交、列表行操作等跨页面场景。
 */
import { useCallback, useMemo, useState } from 'react'

/**
 * 可被加载态包装的同步或异步函数。
 */
type LoadableFunction<TArgs extends unknown[], TResult> = (...args: TArgs) => TResult | Promise<TResult>

/**
 * 单步加载态返回值。
 */
export type SingleLoadingResult<TArgs extends unknown[], TResult> = [(...args: TArgs) => Promise<TResult | undefined>, boolean]

/**
 * 多实例加载态返回值。
 */
export type MultiLoadingResult<TKey, TArgs extends unknown[], TResult> = [
  (...args: TArgs) => Promise<TResult>,
  (uniqueKey: TKey) => boolean,
  TKey[],
]

/**
 * 为单个异步动作提供加载态。
 *
 * 适用于表单提交、确认操作等同一时间只允许执行一次的动作。重复触发时直接返回
 * `undefined`，避免双提交；业务错误继续抛给调用方处理。
 */
export function useSingleLoading<TArgs extends unknown[], TResult>(
  func: LoadableFunction<TArgs, TResult>,
): SingleLoadingResult<TArgs, TResult> {
  const [loading, setLoading] = useState(false)

  const proxyFunc = useCallback(
    async (...args: TArgs) => {
      if (loading) {
        return undefined
      }
      setLoading(true)
      try {
        return await Promise.resolve(func(...args))
      } finally {
        setLoading(false)
      }
    },
    [func, loading],
  )

  return [proxyFunc, loading]
}

/**
 * 为多个独立对象提供加载态。
 *
 * 适用于列表行级操作，例如按资源 ID 判断某一行是否正在保存。相同 key 的操作会
 * 独立进入和退出队列；调用方可用 `isLoading(key)` 渲染局部加载反馈。
 */
export function useMultiLoading<TKey, TArgs extends unknown[], TResult>(
  func: LoadableFunction<TArgs, TResult>,
  getLoadUniqueKey: (...args: TArgs) => TKey,
): MultiLoadingResult<TKey, TArgs, TResult> {
  const [loadingKeys, setLoadingKeys] = useState<TKey[]>([])

  const proxyFunc = useCallback(
    async (...args: TArgs) => {
      const loadUniqueKey = getLoadUniqueKey(...args)
      setLoadingKeys((current) => [...current, loadUniqueKey])
      try {
        return await Promise.resolve(func(...args))
      } finally {
        setLoadingKeys((current) => current.filter((item) => item !== loadUniqueKey))
      }
    },
    [func, getLoadUniqueKey],
  )

  const isLoading = useMemo(() => {
    return (uniqueKey: TKey) => loadingKeys.includes(uniqueKey)
  }, [loadingKeys])

  return [proxyFunc, isLoading, loadingKeys]
}
```

- [ ] **Step 2: Run TypeScript build**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm build
```

Expected: build completes without TypeScript errors.

- [ ] **Step 3: Commit Task 1**

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
git add src/shared/hooks/useLoading.ts
git commit -m "新增通用加载态 Hook"
```

## Task 2: Wire Import Submit Through useSingleLoading

**Files:**
- Modify: `src/pages/console/skills/SkillsPage.tsx`

**Interfaces:**
- Consumes: `useSingleLoading` from `@/shared/hooks/useLoading`
- Produces: `submitSourceFormWithLoading: () => Promise<void | undefined>`
- Produces: `sourceSubmitting: boolean`

- [ ] **Step 1: Import the hook**

Modify the imports in `src/pages/console/skills/SkillsPage.tsx`:

```ts
import { Button } from '@/shared/components/ui/button'
import { useSingleLoading } from '@/shared/hooks/useLoading'
```

- [ ] **Step 2: Remove manual submit state**

Remove this state declaration from `SkillsPage`:

```ts
const [sourceSubmitting, setSourceSubmitting] = useState(false)
```

- [ ] **Step 3: Simplify submitSourceForm**

Replace `submitSourceForm` with this implementation:

```ts
const submitSourceForm = useCallback(async () => {
  try {
    await importGithubSkillSource(sourceForm)
    setSourceDialogOpen(false)
    setView('sources')
    toast.success('Skill Source 已导入，可以在列表中查看条目并检查更新。')
    await loadSources()
  } catch (err) {
    toast.error(errorMessage(err, '导入 Skill Source 失败'))
  }
}, [loadSources, sourceForm])
```

- [ ] **Step 4: Create the wrapped submit function**

Immediately after `submitSourceForm`, add:

```ts
const [submitSourceFormWithLoading, sourceSubmitting] = useSingleLoading(submitSourceForm)
```

- [ ] **Step 5: Pass the wrapped submit function to the dialog**

In the `SkillSourceImportDialog` props, replace:

```tsx
onSubmit={submitSourceForm}
```

with:

```tsx
onSubmit={submitSourceFormWithLoading}
```

- [ ] **Step 6: Run TypeScript build**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm build
```

Expected: build completes without TypeScript errors.

- [ ] **Step 7: Commit Task 2**

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
git add src/pages/console/skills/SkillsPage.tsx
git commit -m "接入导入提交加载态"
```

## Task 3: Render Import Button Loading Feedback

**Files:**
- Modify: `src/pages/console/skills/components/SkillSourceImportDialog.tsx`

**Interfaces:**
- Consumes: `submitting: boolean`
- Consumes: `onSubmit: () => Promise<void | undefined>`

- [ ] **Step 1: Import Loader2**

Add this import to `src/pages/console/skills/components/SkillSourceImportDialog.tsx`:

```ts
import { Loader2 } from 'lucide-react'
```

- [ ] **Step 2: Allow the submit callback to return undefined**

Change the `onSubmit` prop type from:

```ts
onSubmit: () => Promise<void>
```

to:

```ts
onSubmit: () => Promise<void | undefined>
```

- [ ] **Step 3: Add the spinner to the submit button**

Replace the submit button with:

```tsx
<Button disabled={submitting} onClick={() => void onSubmit()}>
  {submitting && <Loader2 data-icon="inline-start" className="animate-spin" />}
  {submitting ? '导入中' : '导入'}
</Button>
```

Keep the existing cancel button disabled while `submitting`:

```tsx
<Button variant="outline" disabled={submitting} onClick={() => onOpenChange(false)}>
  取消
</Button>
```

- [ ] **Step 4: Run full verification**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm build
pnpm lint
```

Expected: both commands complete successfully.

- [ ] **Step 5: Manual UI verification**

Run the dev server:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm dev
```

Expected: Vite prints a local URL such as `http://localhost:5173/`.

Open the Skill Source page and verify:

- Clicking “导入” immediately shows a spinning `Loader2` icon and “导入中”.
- “取消” and “导入” are disabled while the request is pending.
- Successful import closes the dialog and refreshes the Skill Source list.
- Failed import keeps the dialog open, restores the button, and shows the existing toast error.

- [ ] **Step 6: Commit Task 3**

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
git add src/pages/console/skills/components/SkillSourceImportDialog.tsx
git commit -m "补充导入按钮加载反馈"
```

## Task 4: Final Verification

**Files:**
- Inspect: `src/shared/hooks/useLoading.ts`
- Inspect: `src/pages/console/skills/SkillsPage.tsx`
- Inspect: `src/pages/console/skills/components/SkillSourceImportDialog.tsx`

**Interfaces:**
- Consumes: all previous task outputs.
- Produces: verified working state.

- [ ] **Step 1: Check changed files**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
git status --short
```

Expected: no unexpected unrelated changes. If there are uncommitted implementation changes, inspect them before continuing.

- [ ] **Step 2: Run final build and lint**

Run:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
pnpm build
pnpm lint
```

Expected: both commands complete successfully.

- [ ] **Step 3: Review implementation scope**

Confirm these facts from the diff:

- Only the import submit flow uses `useSingleLoading`.
- Existing check/update/prepare loading flows are not migrated.
- `useLoading.ts` has no dependency on `pages` or `features`.
- `SkillSourceImportDialog` still receives state and callbacks through props.

- [ ] **Step 4: Commit any final fixes**

If Step 2 or Step 3 required fixes, commit them:

```bash
cd /Users/xiaou/code/u-tools-gateway/frontend
git add src/shared/hooks/useLoading.ts src/pages/console/skills/SkillsPage.tsx src/pages/console/skills/components/SkillSourceImportDialog.tsx
git commit -m "修正导入加载态细节"
```

If there were no fixes, do not create an empty commit.

