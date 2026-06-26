/**
 * 应用路由表。
 *
 * 路由配置集中在 app 层，负责把浏览器 URL 映射到 pages 页面组件。
 * 页面组件仍保持在 pages 目录，避免路由配置与页面实现互相混杂。
 */
import { createBrowserRouter } from 'react-router'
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
    element: <LoginPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
