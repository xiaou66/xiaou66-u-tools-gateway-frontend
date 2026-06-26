/**
 * React 应用浏览器入口。
 *
 * 该文件只负责挂载根组件和加载全局样式，避免启动入口与页面实现耦合。
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/app/App'
import '@/shared/styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
