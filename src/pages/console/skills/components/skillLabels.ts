/**
 * Skill 页面展示文案。
 *
 * 技能类型和内容格式是 Skill 页面专属展示语义，当前只在技能配置页内复用。
 */
import type { ContentFormat, SkillType } from '@/features/ai-config/types'

/**
 * 技能类型展示文案。
 */
export const SKILL_TYPE_LABELS: Record<SkillType, string> = {
  PROMPT: '提示词',
  SOP: '操作规范',
  WORKFLOW: '工作流',
  KNOWLEDGE: '知识库',
  CLIENT_INSTRUCTION: '客户端指令',
}

/**
 * 内容格式展示文案。
 */
export const CONTENT_FORMAT_LABELS: Record<ContentFormat, string> = {
  MARKDOWN: 'Markdown',
  YAML: 'YAML',
  JSON: 'JSON',
  TEXT: '纯文本',
}
