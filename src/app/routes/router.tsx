/**
 * 应用路由表。
 *
 * 路由配置集中声明认证、强制改密和页面权限边界；实际状态机位于同层守卫，
 * 页面组件不再自行读取 Token 或复制权限判断。
 */
import type { ReactNode } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { CONSOLE_PAGES, type ConsolePageKey } from '@/features/auth/permissions'
import { ConsoleLayout } from '@/pages/console/ConsoleLayout'
import { AuditLogsPage } from '@/pages/console/audit/AuditLogsPage'
import { CapabilitiesPage } from '@/pages/console/capabilities/CapabilitiesPage'
import { DashboardPage } from '@/pages/console/dashboard/DashboardPage'
import { McpServersPage } from '@/pages/console/mcp/McpServersPage'
import { PrepareContextPage } from '@/pages/console/prepare/PrepareContextPage'
import { PermissionsPage } from '@/pages/console/permissions/PermissionsPage'
import { ProjectsPage } from '@/pages/console/projects/ProjectsPage'
import { RolesPage } from '@/pages/console/roles/RolesPage'
import { ScenariosPage } from '@/pages/console/scenarios/ScenariosPage'
import { SkillsPage } from '@/pages/console/skills/SkillsPage'
import { SystemAuditPage } from '@/pages/console/system-audit/SystemAuditPage'
import { McpTokensPage } from '@/pages/console/tokens/McpTokensPage'
import { UsersPage } from '@/pages/console/users/UsersPage'
import { ChangePasswordPage } from '@/pages/change-password/ChangePasswordPage'
import { LoginPage } from '@/pages/login/LoginPage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import {
  ChangePasswordRoute,
  ConsoleRoute,
  DefaultAuthenticatedRoute,
  ForcePasswordRoute,
  LoginRoute,
  PermissionRoute,
} from './guards'

/** 为共享页面描述符附加路由层页面元素，权限和路径仍由描述符提供。 */
const CONSOLE_PAGE_ELEMENTS: Record<ConsolePageKey, ReactNode> = {
  dashboard: <DashboardPage />,
  'audit-logs': <AuditLogsPage />,
  'system-audit': <SystemAuditPage />,
  projects: <ProjectsPage />,
  scenarios: <ScenariosPage />,
  skills: <SkillsPage />,
  capabilities: <CapabilitiesPage />,
  'mcp-servers': <McpServersPage />,
  prepare: <PrepareContextPage />,
  users: <UsersPage />,
  roles: <RolesPage />,
  permissions: <PermissionsPage />,
  'mcp-tokens': <McpTokensPage />,
}

/** 从页面事实源生成控制台权限子路由。 */
const consolePageRoutes: RouteObject[] = CONSOLE_PAGES.map((page) => ({
  path: page.segment,
  element: <PermissionRoute permission={page.permission}>{CONSOLE_PAGE_ELEMENTS[page.key]}</PermissionRoute>,
}))

/** 应用路由声明，同时供浏览器路由与内存路由测试复用。 */
export const appRoutes: RouteObject[] = [
  { path: '/', element: <DefaultAuthenticatedRoute /> },
  { path: '/login', element: <LoginRoute><LoginPage /></LoginRoute> },
  {
    path: '/change-password',
    element: <ChangePasswordRoute><ChangePasswordPage /></ChangePasswordRoute>,
  },
  {
    path: '/console',
    element: <ConsoleRoute><ConsoleLayout /></ConsoleRoute>,
    children: [
      { index: true, element: <DefaultAuthenticatedRoute /> },
      ...consolePageRoutes,
    ],
  },
  { path: '*', element: <ForcePasswordRoute><NotFoundPage /></ForcePasswordRoute> },
]

/** 浏览器路由实例在模块加载时只创建一次。 */
export const router = createBrowserRouter(appRoutes)
