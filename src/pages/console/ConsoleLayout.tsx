/**
 * 管理台布局。
 *
 * 该布局提供 AI Gateway 后台的稳定框架：左侧可收起导航、右侧内容区和退出
 * 操作。具体资源页面通过 Outlet 渲染，避免每个页面重复实现壳层。
 */
import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  Boxes,
  BrainCircuit,
  ChartNoAxesCombined,
  ChevronLeft,
  ClipboardList,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Route,
  ServerCog,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { cn } from '@/shared/lib/utils'

const navItems = [
  { to: '/console/dashboard', label: '运行概览', icon: LayoutDashboard },
  { to: '/console/audit-logs', label: 'Audit Log', icon: ChartNoAxesCombined },
  { to: '/console/projects', label: '项目配置', icon: FolderKanban },
  { to: '/console/scenarios', label: '场景配置', icon: Route },
  { to: '/console/skills', label: '技能配置', icon: BrainCircuit },
  { to: '/console/capabilities', label: '能力配置', icon: Boxes },
  { to: '/console/mcp-servers', label: 'MCP Server', icon: ServerCog },
  { to: '/console/mcp-tokens', label: 'MCP Token', icon: KeyRound },
  { to: '/console/prepare', label: '上下文调试', icon: ClipboardList },
]

/**
 * 渲染受保护的控制台布局。
 */
export function ConsoleLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { logout } = useAuth()

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '退出失败')
    }
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-20 flex flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ShieldCheck />
          </span>
          {!collapsed && <span className="font-semibold text-sidebar-foreground">AI Gateway</span>}
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className={cn(
                  'flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent',
                  active && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
                  collapsed && 'justify-center px-0',
                )}
              >
                <Icon />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>
        <div className="flex flex-col gap-2 border-t border-sidebar-border p-2">
          <Button variant="ghost" className="w-full justify-start" onClick={() => setCollapsed((value) => !value)}>
            <ChevronLeft className={cn('transition-transform', collapsed && 'rotate-180')} />
            {!collapsed && <span>收起菜单</span>}
          </Button>
          <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
            <LogOut />
            {!collapsed && <span>退出</span>}
          </Button>
        </div>
      </aside>
      <main className={cn('min-h-svh bg-background transition-[padding] duration-200', collapsed ? 'pl-16' : 'pl-64')}>
        <Outlet />
      </main>
    </div>
  )
}
