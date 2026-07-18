/**
 * 日期时间范围纯函数契约。
 *
 * 该模块隔离本地时间字符串的解析、格式化、精度清理、范围校验和快捷范围
 * 计算，确保 UI 组件不会通过 UTC 序列化改变后端 LocalDateTime 语义。
 */
import {
  endOfDay,
  format,
  isAfter,
  isValid,
  parse,
  setHours,
  setMilliseconds,
  setMinutes,
  setSeconds,
  startOfDay,
  subHours,
} from 'date-fns'

/** 公共范围选择器支持的时间精度。 */
export type DateTimePrecision = 'minute' | 'second'

/** 与后端 LocalDateTime 查询参数一致的可选范围。 */
export type DateTimeRangeValue = {
  /** 可选开始时间。 */
  startTime?: string
  /** 可选结束时间。 */
  endTime?: string
}

/** 公共组件编辑中的显示字符串。 */
export type DateTimeRangeDraft = {
  /** 可编辑开始时间。 */
  startTime?: string
  /** 可编辑结束时间。 */
  endTime?: string
}

/** 点击时根据当前本地时间生成范围的快捷项。 */
export type DateTimeRangePreset = {
  /** 用户可见名称。 */
  label: string
  /** 根据点击时刻和精度生成本地时间范围。 */
  resolve: (now: Date, precision: DateTimePrecision) => DateTimeRangeValue
}

/** 草稿校验结果，错误按端点和范围分别呈现。 */
export type DateTimeRangeValidation = {
  /** 当前草稿能否确认。 */
  valid: boolean
  /** 已解析开始日期。 */
  startDate?: Date
  /** 已解析结束日期。 */
  endDate?: Date
  /** 开始端点错误。 */
  startError?: string
  /** 结束端点错误。 */
  endError?: string
  /** 完整范围顺序错误。 */
  rangeError?: string
}

/** 可编辑显示格式。 */
const DISPLAY_PATTERNS: Record<DateTimePrecision, string> = {
  minute: 'yyyy-MM-dd HH:mm',
  second: 'yyyy-MM-dd HH:mm:ss',
}

/** 后端 LocalDateTime 格式。 */
const API_PATTERNS: Record<DateTimePrecision, string> = {
  minute: "yyyy-MM-dd'T'HH:mm",
  second: "yyyy-MM-dd'T'HH:mm:ss",
}

/** 原生 time 输入格式。 */
const TIME_PATTERNS: Record<DateTimePrecision, string> = {
  minute: 'HH:mm',
  second: 'HH:mm:ss',
}

/** 单日小时数。 */
const HOURS_PER_DAY = 24
/** 单小时窗口。 */
const ONE_HOUR = 1
/** 单周自然日数。 */
const DAYS_PER_WEEK = 7
/** 月度排障滚动窗口天数。 */
const DAYS_PER_MONTH_WINDOW = 30

/** 返回当前精度的可编辑显示格式。 */
export const displayPattern = (precision: DateTimePrecision) => DISPLAY_PATTERNS[precision]

/** 返回当前精度的后端 LocalDateTime 格式。 */
export const apiPattern = (precision: DateTimePrecision) => API_PATTERNS[precision]

/** 返回当前精度的原生 time 输入格式。 */
export const timePattern = (precision: DateTimePrecision) => TIME_PATTERNS[precision]

/** 严格解析显示字符串；格式或日历值不合法时不做兜底。 */
export function parseDisplayDateTime(value: string, precision: DateTimePrecision) {
  const parsed = parse(value, displayPattern(precision), new Date(0))
  return isValid(parsed) && format(parsed, displayPattern(precision)) === value ? parsed : undefined
}

/** 严格解析原生 time 输入值；空值、越界值和精度不匹配都返回 undefined。 */
export function parseTimeInput(value: string, precision: DateTimePrecision) {
  const parsed = parse(value, timePattern(precision), new Date(0))
  return isValid(parsed) && format(parsed, timePattern(precision)) === value ? parsed : undefined
}

/** 按当前精度格式化可编辑显示值。 */
export const formatDisplayDateTime = (date: Date, precision: DateTimePrecision) =>
  format(normalizePrecision(date, precision), displayPattern(precision))

/** 按当前精度格式化原生 time 输入值。 */
export const formatTimeInput = (date: Date, precision: DateTimePrecision) =>
  format(normalizePrecision(date, precision), timePattern(precision))

/** 按当前精度格式化后端 LocalDateTime 值。 */
export const formatApiDateTime = (date: Date, precision: DateTimePrecision) =>
  format(normalizePrecision(date, precision), apiPattern(precision))

/** 将后端值转为严格显示值；非法外部值必须显式暴露契约错误。 */
export function apiValueToDisplay(value: string | undefined, precision: DateTimePrecision) {
  if (!value) return ''
  const parsed = parse(value, apiPattern(precision), new Date(0))
  if (!isValid(parsed) || format(parsed, apiPattern(precision)) !== value) {
    throw new TypeError(`日期时间值不符合 ${apiPattern(precision)}：${value}`)
  }
  return formatDisplayDateTime(parsed, precision)
}

/** 校验草稿格式和完整范围顺序。 */
export function validateDateTimeRangeDraft(
  draft: DateTimeRangeDraft,
  precision: DateTimePrecision,
): DateTimeRangeValidation {
  const startDate = draft.startTime ? parseDisplayDateTime(draft.startTime, precision) : undefined
  const endDate = draft.endTime ? parseDisplayDateTime(draft.endTime, precision) : undefined
  const startError = draft.startTime && !startDate ? `开始时间格式应为 ${displayPattern(precision)}` : undefined
  const endError = draft.endTime && !endDate ? `结束时间格式应为 ${displayPattern(precision)}` : undefined
  const rangeError = startDate && endDate && isAfter(startDate, endDate) ? '开始时间不能晚于结束时间' : undefined
  return { valid: !startError && !endError && !rangeError, startDate, endDate, startError, endError, rangeError }
}

/** 将日历日期与已选择时间合并；首次选择端点时使用显式默认时间。 */
export function combineDateAndTime(
  date: Date,
  time: { hours: number; minutes: number; seconds: number },
  precision: DateTimePrecision,
) {
  const withHours = setHours(date, time.hours)
  const withMinutes = setMinutes(withHours, time.minutes)
  const withSeconds = setSeconds(withMinutes, precision === 'minute' ? 0 : time.seconds)
  return setMilliseconds(withSeconds, 0)
}

/** 按精度清除不可见单位，避免隐藏秒或毫秒进入查询。 */
function normalizePrecision(date: Date, precision: DateTimePrecision) {
  const withoutMilliseconds = setMilliseconds(date, 0)
  return precision === 'minute' ? setSeconds(withoutMilliseconds, 0) : withoutMilliseconds
}

/** 创建滚动小时窗口快捷项。 */
function rollingPreset(label: string, hours: number): DateTimeRangePreset {
  return {
    label,
    resolve: (now, precision) => ({
      startTime: formatApiDateTime(subHours(now, hours), precision),
      endTime: formatApiDateTime(now, precision),
    }),
  }
}

/** Element Plus 风格的公共快捷范围。 */
export const DEFAULT_DATE_TIME_RANGE_PRESETS: readonly DateTimeRangePreset[] = [
  {
    label: '今天',
    resolve: (now, precision) => ({
      startTime: formatApiDateTime(startOfDay(now), precision),
      endTime: formatApiDateTime(endOfDay(now), precision),
    }),
  },
  rollingPreset('最近 1 小时', ONE_HOUR),
  rollingPreset('最近 24 小时', HOURS_PER_DAY),
  rollingPreset('最近 7 天', DAYS_PER_WEEK * HOURS_PER_DAY),
  rollingPreset('最近 30 天', DAYS_PER_MONTH_WINDOW * HOURS_PER_DAY),
]
