/**
 * 通用分段选择器。
 *
 * 该组件用于少量互斥选项之间的快速切换，视觉参考 Element Plus Segmented，
 * 样式遵循项目 shadcn 语义色。容器支持横向滚动，适合抽屉、工具栏和筛选区。
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

/**
 * 分段选择器选项。
 */
export type SegmentedOption<T extends string> = {
  /** 选项展示内容。 */
  label: ReactNode
  /** 选项值，作为受控状态的唯一标识。 */
  value: T
  /** 禁用后保留展示但不允许切换。 */
  disabled?: boolean
}

/**
 * 分段选择器属性。
 */
export type SegmentedProps<T extends string> = {
  /** 当前选中的值。 */
  value: T
  /** 可选项列表。 */
  options: SegmentedOption<T>[]
  /** 值变化回调。 */
  onChange: (value: T) => void
  /** 整组禁用，适合加载中或只读场景。 */
  disabled?: boolean
  /** 尺寸，紧凑区域使用 sm，普通工具栏使用 md。 */
  size?: 'sm' | 'md'
  /** 是否撑满父容器宽度。 */
  block?: boolean
  /** 是否允许横向滚动。 */
  scrollable?: boolean
  /** 无可见标签时提供给辅助技术的说明。 */
  ariaLabel?: string
  /** 外层样式扩展。 */
  className?: string
}

/**
 * 渲染受控分段选择器。
 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled = false,
  size = 'md',
  block = false,
  scrollable = true,
  ariaLabel = '分段选择',
  className,
}: SegmentedProps<T>) {
  const groupRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [indicatorStyle, setIndicatorStyle] = useState<CSSProperties>({ opacity: 0 })

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const selectedEl = itemRefs.current[value]
      if (!selectedEl) {
        setIndicatorStyle({ opacity: 0 })
        return
      }
      setIndicatorStyle({
        opacity: 1,
        transform: `translateX(${selectedEl.offsetLeft}px)`,
        width: selectedEl.offsetWidth,
      })
    }

    updateIndicator()
    const resizeObserver = new ResizeObserver(updateIndicator)
    if (groupRef.current) {
      resizeObserver.observe(groupRef.current)
    }
    Object.values(itemRefs.current).forEach((item) => {
      if (item) {
        resizeObserver.observe(item)
      }
    })
    return () => resizeObserver.disconnect()
  }, [options, value])

  useLayoutEffect(() => {
    if (!scrollable) {
      return
    }
    itemRefs.current[value]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [scrollable, value])

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full rounded-xl bg-muted/40 p-1',
        block && 'flex w-full',
        scrollable && 'overflow-x-auto',
        className,
      )}
    >
      <div ref={groupRef} className={cn('relative flex min-w-0 gap-1', block && 'w-full')}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-background shadow-sm transition-all duration-300 ease-out"
          style={indicatorStyle}
        />
        {options.map((option) => {
          const selected = option.value === value
          const itemDisabled = disabled || option.disabled
          return (
            <button
              key={option.value}
              ref={(node) => {
                itemRefs.current[option.value] = node
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={itemDisabled}
              className={cn(
                'relative z-10 shrink-0 rounded-lg font-medium text-muted-foreground transition-colors duration-300 outline-none',
                'hover:text-foreground',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                'disabled:pointer-events-none disabled:opacity-50',
                selected && 'text-foreground',
                size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-sm',
                block && 'flex-1',
              )}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
