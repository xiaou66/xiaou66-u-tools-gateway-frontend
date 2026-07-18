/**
 * 公共日期时间范围选择器。
 *
 * 以 Element Plus datetimerange 为交互参考，用 shadcn/ui 原语提供双端可编辑
 * 字段、日期范围、独立时间、快捷范围和显式确认事务。
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { CalendarIcon } from 'lucide-react'
import { zhCN } from 'react-day-picker/locale'
import type { DateRange } from 'react-day-picker'
import { Button } from '@/shared/components/ui/button'
import { Calendar } from '@/shared/components/ui/calendar'
import { Field, FieldError, FieldLabel } from '@/shared/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@/shared/components/ui/input-group'
import { Input } from '@/shared/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent } from '@/shared/components/ui/popover'
import { Separator } from '@/shared/components/ui/separator'
import {
  DEFAULT_DATE_TIME_RANGE_PRESETS,
  apiValueToDisplay,
  combineDateAndTime,
  formatApiDateTime,
  formatDisplayDateTime,
  formatTimeInput,
  parseDisplayDateTime,
  parseTimeInput,
  timePattern,
  validateDateTimeRangeDraft,
  type DateTimePrecision,
  type DateTimeRangeDraft,
  type DateTimeRangePreset,
  type DateTimeRangeValue,
  type DateTimeRangeValidation,
} from '@/shared/lib/date-time-range'

/** 公共日期时间范围选择器属性。 */
export type DateTimeRangePickerProps = {
  /** 当前已确认范围。 */
  value: DateTimeRangeValue
  /** 用户确定后提交一次新范围。 */
  onValueChange: (value: DateTimeRangeValue) => void
  /** 控制分钟或秒精度。 */
  precision?: DateTimePrecision
  /** 快捷范围；空数组隐藏快捷区。 */
  presets?: readonly DateTimeRangePreset[]
  /** 禁止编辑和打开弹层。 */
  disabled?: boolean
  /** 两个输入段共用的稳定 ID 前缀。 */
  id?: string
  /** 输入段和日历按钮共用的可访问名称前缀。 */
  'aria-label'?: string
}

/** 双月日历启用断点。 */
const DESKTOP_QUERY = '(min-width: 1024px)'
/** 窄屏月份数。 */
const SINGLE_MONTH = 1
/** 桌面月份数。 */
const DOUBLE_MONTHS = 2
/** 中文日历每周从星期一开始。 */
const MONDAY_WEEK_START = 1
/** 分钟精度原生输入步长。 */
const MINUTE_STEP_SECONDS = 60
/** 秒精度原生输入步长。 */
const SECOND_STEP_SECONDS = 1

/** 日期端点携带的时间部分。 */
type TimeParts = {
  /** 24 小时制小时。 */
  hours: number
  /** 分钟。 */
  minutes: number
  /** 秒。 */
  seconds: number
}

/** 首次选择开始日期时使用的时间。 */
const START_OF_DAY_TIME: TimeParts = { hours: 0, minutes: 0, seconds: 0 }
/** 首次选择结束日期时使用的时间。 */
const END_OF_DAY_TIME: TimeParts = { hours: 23, minutes: 59, seconds: 59 }

/** 合并输入框属性。 */
type RangeInputGroupProps = {
  /** Radix Anchor 注入并转发给实际输入容器的引用。 */
  ref?: Ref<HTMLDivElement>
  /** 稳定 ID 前缀。 */
  id: string
  /** 可访问名称前缀。 */
  ariaLabel: string
  /** 当前编辑草稿。 */
  draft: DateTimeRangeDraft
  /** 当前精度。 */
  precision: DateTimePrecision
  /** 当前校验结果。 */
  validation: DateTimeRangeValidation
  /** 是否禁用。 */
  disabled: boolean
  /** 弹层是否已打开。 */
  open: boolean
  /** 替换当前草稿。 */
  onDraftChange: (draft: DateTimeRangeDraft) => void
  /** 请求打开弹层。 */
  onOpen: (trigger: HTMLElement) => void
  /** 按 Enter 时确认当前草稿。 */
  onConfirm: () => void
}

/** 弹层内容属性。 */
type RangePopoverContentProps = {
  /** 稳定 ID 前缀。 */
  id: string
  /** 当前编辑草稿。 */
  draft: DateTimeRangeDraft
  /** 当前精度。 */
  precision: DateTimePrecision
  /** 当前快捷范围。 */
  presets: readonly DateTimeRangePreset[]
  /** 当前校验结果。 */
  validation: DateTimeRangeValidation
  /** 响应式日历月份数。 */
  monthCount: 1 | 2
  /** 替换当前草稿。 */
  onDraftChange: (draft: DateTimeRangeDraft) => void
  /** 确认当前草稿。 */
  onConfirm: () => void
  /** 取消当前草稿。 */
  onCancel: () => void
  /** 清空当前草稿。 */
  onClear: () => void
}

/** 渲染受控范围字段和事务式弹层。 */
export function DateTimeRangePicker({
  value,
  onValueChange,
  precision = 'minute',
  presets = DEFAULT_DATE_TIME_RANGE_PRESETS,
  disabled = false,
  id = 'date-time-range',
  'aria-label': ariaLabel = '时间范围',
}: DateTimeRangePickerProps) {
  const [initialDraft] = useState(() => valueToDraft(value, precision))
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(initialDraft)
  const anchor = useRef<HTMLDivElement | null>(null)
  const lastTrigger = useRef<HTMLElement | null>(null)
  const restoreFocus = useRef(true)
  const restoringFocus = useRef(false)
  const committedDraft = useRef(initialDraft)
  const previousPrecision = useRef(precision)
  const externalValue = useMemo(
    () => ({ startTime: value.startTime, endTime: value.endTime }),
    [value.endTime, value.startTime],
  )
  const previousValue = useRef(externalValue)
  const monthCount = useCalendarMonthCount()
  const validation = useMemo(
    () => validateDateTimeRangeDraft(draft, precision),
    [draft, precision],
  )

  useEffect(() => {
    const oldPrecision = previousPrecision.current
    const precisionChanged = oldPrecision !== precision
    const valueChanged =
      previousValue.current.startTime !== externalValue.startTime ||
      previousValue.current.endTime !== externalValue.endTime
    if (!precisionChanged && !valueChanged) return
    const nextCommittedDraft = precisionChanged
      ? valueToDraftAfterPrecisionChange(externalValue, oldPrecision, precision)
      : valueToDraft(externalValue, precision)
    committedDraft.current = nextCommittedDraft
    previousPrecision.current = precision
    previousValue.current = externalValue
    if (precisionChanged) {
      if (open) {
        setDraft((current) => reformatDraftPrecision(current, oldPrecision, precision))
      } else {
        setDraft(nextCommittedDraft)
      }
      return
    }
    if (!open) setDraft(nextCommittedDraft)
  }, [externalValue, open, precision])

  /** 每次打开都从最新已确认值开始新事务。 */
  const openEditor = (trigger: HTMLElement) => {
    if (disabled || restoringFocus.current) return
    lastTrigger.current = trigger
    if (open) return
    setDraft(committedDraft.current)
    setOpen(true)
  }

  /** 关闭但不提交时丢弃整个草稿。 */
  const cancel = () => {
    setDraft(committedDraft.current)
    setOpen(false)
  }

  /** 只提交已通过严格校验的本地时间范围。 */
  const confirm = () => {
    if (!validation.valid) return
    const nextValue = draftToValue(draft, precision)
    onValueChange(nextValue)
    const nextDraft = valueToDraft(nextValue, precision)
    committedDraft.current = nextDraft
    setDraft(nextDraft)
    setOpen(false)
  }

  /** 统一处理 Escape、点击外部和 Radix 主动关闭。 */
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      cancel()
      return
    }
    setDraft(committedDraft.current)
    setOpen(true)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverAnchor asChild>
        <RangeInputGroup
          ref={anchor}
          id={id}
          ariaLabel={ariaLabel}
          draft={draft}
          precision={precision}
          validation={validation}
          disabled={disabled}
          open={open}
          onDraftChange={setDraft}
          onOpen={openEditor}
          onConfirm={confirm}
        />
      </PopoverAnchor>
      {open && (
        <PopoverContent
          align="start"
          className="max-h-[calc(100vh-1rem)] w-[min(calc(100vw-1rem),42rem)] overflow-y-auto p-2"
          aria-label={`${ariaLabel}选择器`}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (anchor.current?.contains(event.target as Node)) {
              event.preventDefault()
              return
            }
            restoreFocus.current = false
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (restoreFocus.current) {
              restoringFocus.current = true
              lastTrigger.current?.focus()
              restoringFocus.current = false
            }
            restoreFocus.current = true
          }}
        >
          <RangePopoverContent
            id={id}
            draft={draft}
            precision={precision}
            presets={presets}
            validation={validation}
            monthCount={monthCount}
            onDraftChange={setDraft}
            onConfirm={confirm}
            onCancel={cancel}
            onClear={() => setDraft({})}
          />
        </PopoverContent>
      )}
    </Popover>
  )
}

/** 把外部 API 值转换为组件可编辑草稿。 */
function valueToDraft(
  value: DateTimeRangeValue,
  precision: DateTimePrecision,
): DateTimeRangeDraft {
  return {
    ...(value.startTime
      ? { startTime: apiValueToDisplay(value.startTime, precision) }
      : {}),
    ...(value.endTime
      ? { endTime: apiValueToDisplay(value.endTime, precision) }
      : {}),
  }
}

/**
 * 精度切换瞬间兼容调用方先改 precision 或先改 value 的两种 React 更新顺序。
 * 只接受新旧两个明确格式；两者都非法时继续抛出契约错误。
 */
function valueToDraftAfterPrecisionChange(
  value: DateTimeRangeValue,
  oldPrecision: DateTimePrecision,
  newPrecision: DateTimePrecision,
): DateTimeRangeDraft {
  try {
    return valueToDraft(value, newPrecision)
  } catch (newPrecisionError) {
    try {
      const oldDraft = valueToDraft(value, oldPrecision)
      return reformatDraftPrecision(oldDraft, oldPrecision, newPrecision)
    } catch {
      throw newPrecisionError
    }
  }
}

/** 只重新格式化有效草稿；非法草稿保留原文并由新精度校验明确报错。 */
function reformatDraftPrecision(
  draft: DateTimeRangeDraft,
  oldPrecision: DateTimePrecision,
  newPrecision: DateTimePrecision,
): DateTimeRangeDraft {
  const validation = validateDateTimeRangeDraft(draft, oldPrecision)
  if (!validation.valid) return draft
  return {
    ...(validation.startDate
      ? { startTime: formatDisplayDateTime(validation.startDate, newPrecision) }
      : {}),
    ...(validation.endDate
      ? { endTime: formatDisplayDateTime(validation.endDate, newPrecision) }
      : {}),
  }
}

/** 把已通过校验的显示草稿转换为 API 值。 */
function draftToValue(
  draft: DateTimeRangeDraft,
  precision: DateTimePrecision,
): DateTimeRangeValue {
  const validation = validateDateTimeRangeDraft(draft, precision)
  if (!validation.valid) throw new TypeError('不能提交未通过校验的日期时间范围')
  return {
    ...(validation.startDate
      ? { startTime: formatApiDateTime(validation.startDate, precision) }
      : {}),
    ...(validation.endDate
      ? { endTime: formatApiDateTime(validation.endDate, precision) }
      : {}),
  }
}

/** 根据视口返回日历月份数，并监听媒体查询变化。 */
function useCalendarMonthCount(): 1 | 2 {
  const [monthCount, setMonthCount] = useState<1 | 2>(() =>
    window.matchMedia(DESKTOP_QUERY).matches ? DOUBLE_MONTHS : SINGLE_MONTH,
  )

  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_QUERY)
    const updateMonthCount = () => {
      setMonthCount(mediaQuery.matches ? DOUBLE_MONTHS : SINGLE_MONTH)
    }
    updateMonthCount()
    mediaQuery.addEventListener('change', updateMonthCount)
    return () => mediaQuery.removeEventListener('change', updateMonthCount)
  }, [])

  return monthCount
}

/** 渲染一个视觉边界内的开始、结束输入和日历按钮。 */
function RangeInputGroup({
  ref,
  id,
  ariaLabel,
  draft,
  precision: _precision,
  validation,
  disabled,
  open,
  onDraftChange,
  onOpen,
  onConfirm,
}: RangeInputGroupProps): ReactNode {
  const errorId = `${id}-error`
  const handleEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    onConfirm()
  }

  return (
    <InputGroup ref={ref} data-disabled={disabled || undefined}>
      <InputGroupInput
        id={`${id}-start`}
        type="text"
        inputMode="numeric"
        placeholder="开始时间"
        aria-label={`${ariaLabel}开始`}
        aria-invalid={Boolean(validation.startError || validation.rangeError)}
        aria-describedby={validation.valid ? undefined : errorId}
        disabled={disabled}
        value={draft.startTime ?? ''}
        onFocus={(event) => onOpen(event.currentTarget)}
        onKeyDown={handleEnter}
        onChange={(event) =>
          onDraftChange(withEndpoint(draft, 'startTime', event.target.value))
        }
      />
      <InputGroupText className="shrink-0">至</InputGroupText>
      <InputGroupInput
        id={`${id}-end`}
        type="text"
        inputMode="numeric"
        placeholder="结束时间"
        aria-label={`${ariaLabel}结束`}
        aria-invalid={Boolean(validation.endError || validation.rangeError)}
        aria-describedby={validation.valid ? undefined : errorId}
        disabled={disabled}
        value={draft.endTime ?? ''}
        onFocus={(event) => onOpen(event.currentTarget)}
        onKeyDown={handleEnter}
        onChange={(event) =>
          onDraftChange(withEndpoint(draft, 'endTime', event.target.value))
        }
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={`打开${ariaLabel}选择器`}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={disabled}
          onClick={(event) => onOpen(event.currentTarget)}
        >
          <CalendarIcon data-icon="inline-start" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

/** 渲染快捷范围、日历、双端时间和操作按钮。 */
function RangePopoverContent({
  id,
  draft,
  precision,
  presets,
  validation,
  monthCount,
  onDraftChange,
  onConfirm,
  onCancel,
  onClear,
}: RangePopoverContentProps): ReactNode {
  const focusDate = validation.startDate ?? validation.endDate
  const focusTimestamp = focusDate?.getTime()
  const [month, setMonth] = useState(() => focusDate ?? new Date())
  const selectedRange = useMemo<DateRange | undefined>(() => {
    if (!validation.startDate) return undefined
    return { from: validation.startDate, to: validation.endDate }
  }, [validation.endDate, validation.startDate])

  useEffect(() => {
    if (focusTimestamp !== undefined) setMonth(new Date(focusTimestamp))
  }, [focusTimestamp])

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-col gap-2 lg:flex-row">
        {presets.length > 0 && (
          <div className="flex shrink-0 flex-wrap gap-0.5 lg:w-24 lg:flex-col">
            {presets.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="ghost"
                size="xs"
                className="justify-start"
                onClick={() =>
                  onDraftChange(valueToDraft(preset.resolve(new Date(), precision), precision))
                }
              >
                {preset.label}
              </Button>
            ))}
          </div>
        )}
        <Calendar
          mode="range"
          locale={zhCN}
          weekStartsOn={MONDAY_WEEK_START}
          month={month}
          onMonthChange={setMonth}
          selected={selectedRange}
          onSelect={(range) =>
            onDraftChange(dateRangeToDraft(range, draft, precision))
          }
          numberOfMonths={monthCount}
          className="mx-auto p-1 [--cell-size:--spacing(6)]"
        />
      </div>
      <RangeTimeFields
        id={id}
        draft={draft}
        precision={precision}
        validation={validation}
        onDraftChange={onDraftChange}
        onConfirm={onConfirm}
      />
      <FieldError
        id={`${id}-error`}
        errors={[
          validation.startError ? { message: validation.startError } : undefined,
          validation.endError ? { message: validation.endError } : undefined,
          validation.rangeError ? { message: validation.rangeError } : undefined,
        ]}
      />
      <Separator />
      <div className="flex items-center justify-between gap-1.5">
        <Button type="button" variant="ghost" size="xs" aria-label="清空时间范围" onClick={onClear}>
          清空
        </Button>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="xs" aria-label="取消时间范围" onClick={onCancel}>
            取消
          </Button>
          <Button type="button" size="xs" aria-label="确定时间范围" disabled={!validation.valid} onClick={onConfirm}>
            确定
          </Button>
        </div>
      </div>
    </div>
  )
}

/** 弹层双端时间字段属性。 */
type RangeTimeFieldsProps = {
  /** 稳定 ID 前缀。 */
  id: string
  /** 当前编辑草稿。 */
  draft: DateTimeRangeDraft
  /** 当前精度。 */
  precision: DateTimePrecision
  /** 当前校验结果。 */
  validation: DateTimeRangeValidation
  /** 替换当前草稿。 */
  onDraftChange: (draft: DateTimeRangeDraft) => void
  /** 按 Enter 时确认当前草稿。 */
  onConfirm: () => void
}

/** 分别编辑已有开始日期和结束日期的时间部分。 */
function RangeTimeFields({
  id,
  draft,
  precision,
  validation,
  onDraftChange,
  onConfirm,
}: RangeTimeFieldsProps): ReactNode {
  const step = precision === 'minute' ? MINUTE_STEP_SECONDS : SECOND_STEP_SECONDS
  /** 渲染一个只能在端点日期存在时编辑的时间字段。 */
  const renderField = (endpoint: 'startTime' | 'endTime', label: string, date?: Date) => (
    <Field orientation="horizontal" data-disabled={!date || undefined}>
      <FieldLabel className="shrink-0" htmlFor={`${id}-${endpoint}-clock`}>{label}</FieldLabel>
      <Input
        id={`${id}-${endpoint}-clock`}
        type="time"
        step={step}
        disabled={!date}
        value={date ? formatTimeInput(date, precision) : ''}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          onConfirm()
        }}
        onChange={(event) =>
          onDraftChange(updateEndpointTime({
            draft,
            endpoint,
            date,
            timeValue: event.target.value,
            precision,
          }))
        }
      />
    </Field>
  )

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {renderField('startTime', '开始时刻', validation.startDate)}
      {renderField('endTime', '结束时刻', validation.endDate)}
    </div>
  )
}

/** 用一个输入值替换或移除指定草稿端点。 */
function withEndpoint(
  draft: DateTimeRangeDraft,
  endpoint: 'startTime' | 'endTime',
  value: string,
): DateTimeRangeDraft {
  const nextDraft = { ...draft }
  if (value) nextDraft[endpoint] = value
  else delete nextDraft[endpoint]
  return nextDraft
}

/** 从 Date 提取 24 小时制时间部分。 */
function timePartsFromDate(date: Date): TimeParts {
  return {
    hours: date.getHours(),
    minutes: date.getMinutes(),
    seconds: date.getSeconds(),
  }
}

/** 合并日历日期与原端点时间；非法原草稿必须显式失败。 */
function mergeDateWithDraftTime(options: {
  /** 新日历日期。 */
  date: Date
  /** 原端点显示值。 */
  currentValue?: string
  /** 端点首次选择时的默认时间。 */
  defaultTime: TimeParts
  /** 当前精度。 */
  precision: DateTimePrecision
}): string {
  const { date, currentValue, defaultTime, precision } = options
  const currentDate = currentValue
    ? parseDisplayDateTime(currentValue, precision)
    : undefined
  if (currentValue && !currentDate) throw new TypeError('不能用日历覆盖非法日期时间草稿')
  const time = currentDate ? timePartsFromDate(currentDate) : defaultTime
  return formatDisplayDateTime(combineDateAndTime(date, time, precision), precision)
}

/** 把 DayPicker 范围转换为显示草稿，并显式应用双端默认时间。 */
function dateRangeToDraft(
  range: DateRange | undefined,
  draft: DateTimeRangeDraft,
  precision: DateTimePrecision,
): DateTimeRangeDraft {
  if (!range?.from) return {}
  const startTime = mergeDateWithDraftTime({
    date: range.from,
    currentValue: draft.startTime,
    defaultTime: START_OF_DAY_TIME,
    precision,
  })
  if (!range.to) return { startTime }
  return {
    startTime,
    endTime: mergeDateWithDraftTime({
      date: range.to,
      currentValue: draft.endTime,
      defaultTime: END_OF_DAY_TIME,
      precision,
    }),
  }
}

/** 更新时间输入对应端点，空时间明确移除该端点。 */
function updateEndpointTime(options: {
  /** 当前草稿。 */
  draft: DateTimeRangeDraft
  /** 要更新的端点。 */
  endpoint: 'startTime' | 'endTime'
  /** 端点当前有效日期。 */
  date?: Date
  /** 原生 time 输入值。 */
  timeValue: string
  /** 当前精度。 */
  precision: DateTimePrecision
}): DateTimeRangeDraft {
  const { draft, endpoint, date, timeValue, precision } = options
  if (!timeValue) return withEndpoint(draft, endpoint, '')
  if (!date) throw new TypeError('不能为缺少日期的端点设置时间')
  const parsedTime = parseTimeInput(timeValue, precision)
  if (!parsedTime) throw new TypeError(`时间值不符合 ${timePattern(precision)}：${timeValue}`)
  const nextDate = combineDateAndTime(date, timePartsFromDate(parsedTime), precision)
  return withEndpoint(draft, endpoint, formatDisplayDateTime(nextDate, precision))
}
