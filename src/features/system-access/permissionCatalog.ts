/**
 * 权限目录中文分组规则。
 *
 * 后端返回稳定英文领域与资源标识，管理界面必须以固定中文业务名称展示；
 * 未登记标识会显式失败，避免静默回退为难以理解的英文协议值。
 */
import type { SystemPermission } from './types'

/** 第一版权限领域的固定中文名称。 */
const DOMAIN_LABELS: Record<string, string> = {
  system: '系统管理',
  ai: 'AI 配置',
}

/** 第一版权限资源的固定中文名称。 */
const RESOURCE_LABELS: Record<string, string> = {
  user: '用户管理',
  role: '角色管理',
  permission: '权限目录',
  audit: '审计管理',
  dashboard: '运行概览',
  project: '项目管理',
  scenario: '场景管理',
  skill: '技能管理',
  capability: '能力管理',
  'mcp-server': 'MCP Server 管理',
  'mcp-token': 'MCP Token 管理',
  context: '上下文调试',
}

/** 单个资源分组。 */
export type PermissionResourceGroup = {
  /** 稳定资源标识。 */
  resource: string
  /** 中文资源名称。 */
  label: string
  /** 该资源下按展示顺序排列的权限。 */
  permissions: SystemPermission[]
}

/** 单个领域分组。 */
export type PermissionDomainGroup = {
  /** 稳定领域标识。 */
  domain: string
  /** 中文领域名称。 */
  label: string
  /** 该领域下的资源分组。 */
  resources: PermissionResourceGroup[]
}

/** 按展示顺序将固定权限目录组织为领域与资源两级分组。 */
export function groupPermissions(items: SystemPermission[]): PermissionDomainGroup[] {
  const domains = new Map<string, Map<string, SystemPermission[]>>()
  for (const item of [...items].sort((left, right) => left.displayOrder - right.displayOrder)) {
    const resources = domains.get(item.domain) || new Map<string, SystemPermission[]>()
    const permissions = resources.get(item.resource) || []
    permissions.push(item)
    resources.set(item.resource, permissions)
    domains.set(item.domain, resources)
  }
  return Array.from(domains, ([domain, resources]) => ({
    domain,
    label: requiredLabel(DOMAIN_LABELS, domain, '领域'),
    resources: Array.from(resources, ([resource, permissions]) => ({
      resource,
      label: requiredLabel(RESOURCE_LABELS, resource, '资源'),
      permissions,
    })),
  }))
}

/** 读取固定中文标签，未知协议值必须显式暴露。 */
function requiredLabel(labels: Record<string, string>, value: string, kind: string): string {
  const label = labels[value]
  if (!label) throw new Error(`权限目录包含未登记${kind}：${value}`)
  return label
}
