/**
 * 应用路由表。
 *
 * 路由配置集中声明认证、强制改密和页面权限边界；实际状态机位于同层守卫，
 * 页面组件不再自行读取 Token 或复制权限判断。
 */
import { createBrowserRouter, type RouteObject } from 'react-router'
import { PERMISSIONS } from '@/features/auth/permissions'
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
      { path: 'dashboard', element: <PermissionRoute permission={PERMISSIONS.AI_DASHBOARD_READ}><DashboardPage /></PermissionRoute> },
      { path: 'audit-logs', element: <PermissionRoute permission={PERMISSIONS.AI_AUDIT_READ}><AuditLogsPage /></PermissionRoute> },
      { path: 'system-audit', element: <PermissionRoute permission={PERMISSIONS.SYSTEM_AUDIT_READ}><SystemAuditPage /></PermissionRoute> },
      { path: 'projects', element: <PermissionRoute permission={PERMISSIONS.AI_PROJECT_READ}><ProjectsPage /></PermissionRoute> },
      { path: 'scenarios', element: <PermissionRoute permission={PERMISSIONS.AI_SCENARIO_READ}><ScenariosPage /></PermissionRoute> },
      { path: 'skills', element: <PermissionRoute permission={PERMISSIONS.AI_SKILL_READ}><SkillsPage /></PermissionRoute> },
      { path: 'capabilities', element: <PermissionRoute permission={PERMISSIONS.AI_CAPABILITY_READ}><CapabilitiesPage /></PermissionRoute> },
      { path: 'mcp-servers', element: <PermissionRoute permission={PERMISSIONS.AI_MCP_SERVER_READ}><McpServersPage /></PermissionRoute> },
      { path: 'prepare', element: <PermissionRoute permission={PERMISSIONS.AI_CONTEXT_PREPARE}><PrepareContextPage /></PermissionRoute> },
      { path: 'users', element: <PermissionRoute permission={PERMISSIONS.SYSTEM_USER_READ}><UsersPage /></PermissionRoute> },
      { path: 'roles', element: <PermissionRoute permission={PERMISSIONS.SYSTEM_ROLE_READ}><RolesPage /></PermissionRoute> },
      { path: 'permissions', element: <PermissionRoute permission={PERMISSIONS.SYSTEM_PERMISSION_READ}><PermissionsPage /></PermissionRoute> },
      { path: 'mcp-tokens', element: <PermissionRoute permission={null}><McpTokensPage /></PermissionRoute> },
    ],
  },
  { path: '*', element: <ForcePasswordRoute><NotFoundPage /></ForcePasswordRoute> },
]

/** 浏览器路由实例在模块加载时只创建一次。 */
export const router = createBrowserRouter(appRoutes)
