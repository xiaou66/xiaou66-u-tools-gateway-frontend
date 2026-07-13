/**
 * 管理台权限导航布局。
 *
 * 该布局提供稳定宽度的可收起侧栏，并按当前身份过滤运行、AI 配置和访问
 * 管理三组入口。路由守卫仍是页面访问边界，导航过滤只负责减少无效入口。
 */
import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  Activity,
  Boxes,
  BrainCircuit,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  FileClock,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  ListTree,
  LogOut,
  Route,
  ServerCog,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { CONSOLE_PAGE_BY_KEY, type ConsolePageDescriptor } from '@/features/auth/permissions'
import { Button } from '@/shared/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/shared/components/ui/collapsible'
import { cn } from '@/shared/lib/utils'

/** 单个控制台导航入口。 */
type NavigationItem = {
  /** 共享页面路径与权限描述。 */
  page: ConsolePageDescriptor
  /** 面向用户的入口名称。 */
  label: string
  /** 与页面语义一致的 Lucide 图标。 */
  icon: LucideIcon
}

/** 可折叠导航分组。 */
type NavigationGroup = {
  /** 分组名称。 */
  label: string
  /** 收起侧栏时用于识别分组的图标。 */
  icon: LucideIcon
  /** 分组内按产品声明顺序排列的页面入口。 */
  items: readonly NavigationItem[]
}

/** 控制台导航声明，顺序与 ACCESSIBLE_ROUTES 保持一致。 */
const NAVIGATION_GROUPS: readonly NavigationGroup[] = [
  {
    label: '运行',
    icon: Activity,
    items: [
      { page: CONSOLE_PAGE_BY_KEY.dashboard, label: '运行概览', icon: LayoutDashboard },
      { page: CONSOLE_PAGE_BY_KEY['audit-logs'], label: 'MCP 审计', icon: ChartNoAxesCombined },
      { page: CONSOLE_PAGE_BY_KEY['system-audit'], label: '系统审计', icon: FileClock },
    ],
  },
  {
    label: 'AI 配置',
    icon: SlidersHorizontal,
    items: [
      { page: CONSOLE_PAGE_BY_KEY.projects, label: '项目', icon: FolderKanban },
      { page: CONSOLE_PAGE_BY_KEY.scenarios, label: '场景', icon: Route },
      { page: CONSOLE_PAGE_BY_KEY.skills, label: '技能', icon: BrainCircuit },
      { page: CONSOLE_PAGE_BY_KEY.capabilities, label: '能力', icon: Boxes },
      { page: CONSOLE_PAGE_BY_KEY['mcp-servers'], label: 'MCP Server', icon: ServerCog },
      { page: CONSOLE_PAGE_BY_KEY.prepare, label: '上下文调试', icon: ClipboardList },
    ],
  },
  {
    label: '访问管理',
    icon: ShieldCheck,
    items: [
      { page: CONSOLE_PAGE_BY_KEY.users, label: '用户', icon: UserRound },
      { page: CONSOLE_PAGE_BY_KEY.roles, label: '角色', icon: UsersRound },
      { page: CONSOLE_PAGE_BY_KEY.permissions, label: '权限目录', icon: ListTree },
      { page: CONSOLE_PAGE_BY_KEY['mcp-tokens'], label: 'MCP Token', icon: KeyRound },
    ],
  },
]

/** 渲染受保护的控制台布局。 */
export function ConsoleLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { hasPermission, logout } = useAuth()
  const groups = NAVIGATION_GROUPS
    .map((group) => ({ ...group, items: group.items.filter((item) => item.page.permission === null || hasPermission(item.page.permission)) }))
    .filter((group) => group.items.length > 0)

  /** 注销成功后替换历史记录，失败时保留当前控制台。 */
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
      <aside className={cn(
        'fixed inset-y-0 left-0 z-20 flex flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-64',
      )}>
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ShieldCheck />
          </span>
          {!collapsed && <span className="font-semibold text-sidebar-foreground">AI Gateway</span>}
        </div>
        <nav className="flex flex-1 flex-col gap-2 overflow-y-auto p-2" aria-label="控制台导航">
          {groups.map((group) => (
            <NavigationGroupSection
              key={group.label}
              group={group}
              collapsed={collapsed}
              currentPath={location.pathname}
            />
          ))}
        </nav>
        <div className="flex flex-col gap-2 border-t border-sidebar-border p-2">
          <Button
            variant="ghost"
            className={cn('w-full justify-start', collapsed && 'justify-center')}
            aria-label={collapsed ? '展开菜单' : '收起菜单'}
            onClick={() => setCollapsed((value) => !value)}
          >
            <ChevronLeft className={cn('transition-transform', collapsed && 'rotate-180')} />
            {!collapsed && <span>收起菜单</span>}
          </Button>
          <Button
            variant="ghost"
            className={cn('w-full justify-start', collapsed && 'justify-center')}
            aria-label="退出"
            onClick={handleLogout}
          >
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

/** 渲染单个权限过滤后的折叠分组，当前路由所在分组始终保持展开。 */
function NavigationGroupSection({
  group,
  collapsed,
  currentPath,
}: {
  group: NavigationGroup
  collapsed: boolean
  currentPath: string
}) {
  const [open, setOpen] = useState(true)
  const active = group.items.some((item) => item.page.path === currentPath)
  const GroupIcon = group.icon

  return (
    <Collapsible open={active || open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className={cn('group w-full justify-between', collapsed && 'justify-center px-0')}
          aria-label={group.label}
        >
          <span className="flex min-w-0 items-center gap-2">
            <GroupIcon data-icon="inline-start" />
            {!collapsed && <span>{group.label}</span>}
          </span>
          {!collapsed && <ChevronDown data-icon="inline-end" className="transition-transform group-aria-expanded:rotate-180" />}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-1 pt-1">
        {group.items.map((item) => (
          <NavigationLink key={item.page.path} item={item} collapsed={collapsed} active={item.page.path === currentPath} />
        ))}
      </CollapsibleContent>
    </Collapsible>
  )
}

/** 渲染固定高度导航入口，并在收起态保留可访问名称。 */
function NavigationLink({ item, collapsed, active }: { item: NavigationItem; collapsed: boolean; active: boolean }) {
  const Icon = item.icon
  return (
    <Link
      to={item.page.path}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent',
        active && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
        collapsed && 'justify-center px-0',
      )}
    >
      <Icon />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  )
}
