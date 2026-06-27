/**
 * 标签输入组件。
 *
 * AI 配置对象需要维护普通标签和技术栈标签。第一版不做独立标签管理页，因此
 * 通过这个轻量输入组件在表单内完成添加、去重和移除。
 */
import type { ChangeEvent, KeyboardEvent } from 'react'
import { useState } from 'react'
import { X } from 'lucide-react'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

/**
 * 标签输入属性。
 */
export type TagInputProps = {
  /**
   * 当前标签值。
   */
  value: string[]
  /**
   * 标签变化回调。
   */
  onChange: (value: string[]) => void
  /**
   * 输入框占位说明。
   */
  placeholder?: string
}

/**
 * 渲染支持回车和逗号分隔的标签输入。
 */
export function TagInput({ value, onChange, placeholder }: TagInputProps) {
  const [draft, setDraft] = useState('')

  const addTags = (rawValue: string) => {
    const nextTags = rawValue
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)

    if (nextTags.length === 0) {
      return
    }

    onChange(Array.from(new Set([...value, ...nextTags])))
    setDraft('')
  }

  const removeTag = (tag: string) => {
    onChange(value.filter((item) => item !== tag))
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value
    if (nextValue.includes(',')) {
      addTags(nextValue)
      return
    }
    setDraft(nextValue)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') {
      return
    }

    event.preventDefault()
    addTags(draft)
  }

  return (
    <div className="flex flex-col gap-2">
      <Input value={draft} onChange={handleChange} onKeyDown={handleKeyDown} placeholder={placeholder} />
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              <span>{tag}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-4 rounded-full"
                aria-label={`移除 ${tag}`}
                onClick={() => removeTag(tag)}
              >
                <X />
              </Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
