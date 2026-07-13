/**
 * 权限目录后台 API。
 *
 * 权限由代码与数据库迁移共同定义，前端只消费只读目录，刻意不暴露任何
 * 创建、修改或删除方法。
 */
import { apiGet } from '@/shared/api/http'
import type { SystemPermission } from '../types'

/** 权限目录后台接口固定前缀。 */
const PERMISSION_API_PREFIX = '/admin/system/permissions'

/** 读取固定权限目录。 */
export function listPermissions(): Promise<SystemPermission[]> {
  return apiGet(`${PERMISSION_API_PREFIX}/list`)
}
