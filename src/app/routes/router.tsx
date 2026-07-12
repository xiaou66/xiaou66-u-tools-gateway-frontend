/**
 * 应用路由表。
 *
 * 路由配置集中在 app 层，负责把浏览器 URL 映射到 pages 页面组件。
 * 页面组件仍保持在 pages 目录，避免路由配置与页面实现互相混杂。
 */
import { Navigate, createBrowserRouter } from 'react-router'
import { ConsoleLayout } from '@/pages/console/ConsoleLayout'
import { CapabilitiesPage } from '@/pages/console/capabilities/CapabilitiesPage'
import { AuditLogsPage } from '@/pages/console/audit/AuditLogsPage'
import { DashboardPage } from '@/pages/console/dashboard/DashboardPage'
import { McpServersPage } from '@/pages/console/mcp/McpServersPage'
import { PrepareContextPage } from '@/pages/console/prepare/PrepareContextPage'
import { ProjectsPage } from '@/pages/console/projects/ProjectsPage'
import { ScenariosPage } from '@/pages/console/scenarios/ScenariosPage'
import { SkillsPage } from '@/pages/console/skills/SkillsPage'
import { McpTokensPage } from '@/pages/console/tokens/McpTokensPage'
import { LoginPage } from '@/pages/login/LoginPage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'

/**
 * 浏览器路由实例。
 *
 * router 需要在 React 渲染树外创建，避免组件重新渲染时重复创建路由状态。
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/console/dashboard" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/console',
    element: <ConsoleLayout />,
    children: [
      { index: true, element: <Navigate to="/console/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'audit-logs', element: <AuditLogsPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'scenarios', element: <ScenariosPage /> },
      { path: 'skills', element: <SkillsPage /> },
      { path: 'capabilities', element: <CapabilitiesPage /> },
      { path: 'mcp-servers', element: <McpServersPage /> },
      { path: 'mcp-tokens', element: <McpTokensPage /> },
      { path: 'prepare', element: <PrepareContextPage /> },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
