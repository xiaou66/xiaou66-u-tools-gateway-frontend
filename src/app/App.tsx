/**
 * 应用根组件。
 *
 * 该文件只负责装配页面入口，为后续接入路由、全局 Provider 和错误边界
 * 预留稳定位置，避免把页面展示与应用级配置混在同一个文件中。
 */
import { RouterProvider } from 'react-router'
import { router } from '@/app/routes/router'

/**
 * 渲染应用路由容器。
 *
 * 页面匹配与跳转状态由 React Router 管理，App 保持应用级装配职责。
 */
function App() {
  return <RouterProvider router={router} />
}

export default App
