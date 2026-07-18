/**
 * 公共日期时间范围契约测试。
 *
 * 这些测试固定 LocalDateTime 字符串、精度与开放区间语义，防止 UI 改动引入
 * UTC 转换、静默纠错或接口字段变化。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_DATE_TIME_RANGE_PRESETS,
  apiValueToDisplay,
  formatApiDateTime,
  formatTimeInput,
  parseDisplayDateTime,
  parseTimeInput,
  validateDateTimeRangeDraft,
} from './date-time-range'

describe('date-time-range', () => {
  afterEach(() => vi.useRealTimers())

  /** 分钟和秒精度必须使用本地 LocalDateTime 格式，不得追加 Z。 */
  it('按精度格式化本地时间', () => {
    const date = new Date(2026, 6, 18, 9, 30, 45, 987)
    expect(formatApiDateTime(date, 'minute')).toBe('2026-07-18T09:30')
    expect(formatApiDateTime(date, 'second')).toBe('2026-07-18T09:30:45')
    expect(apiValueToDisplay('2026-07-18T09:30', 'minute')).toBe('2026-07-18 09:30')
    expect(formatTimeInput(date, 'second')).toBe('09:30:45')
  })

  /** 不存在的日期、错位分隔符和精度不匹配必须明确失败。 */
  it('严格拒绝非法显示值', () => {
    expect(parseDisplayDateTime('2026-02-30 09:30', 'minute')).toBeUndefined()
    expect(parseDisplayDateTime('2026/07/18 09:30', 'minute')).toBeUndefined()
    expect(parseDisplayDateTime('2026-07-18 09:30:45', 'minute')).toBeUndefined()
    expect(parseTimeInput('09:30:45', 'minute')).toBeUndefined()
    expect(parseTimeInput('24:00', 'minute')).toBeUndefined()
    expect(() => apiValueToDisplay('2026-02-30T09:30', 'minute')).toThrow(TypeError)
  })

  /** 开放区间允许确认，完整范围必须满足开始不晚于结束。 */
  it('校验开放区间与完整范围', () => {
    expect(validateDateTimeRangeDraft({ startTime: '2026-07-18 09:30' }, 'minute').valid).toBe(true)
    expect(validateDateTimeRangeDraft({ endTime: '2026-07-18 18:00' }, 'minute').valid).toBe(true)
    expect(validateDateTimeRangeDraft({
      startTime: '2026-07-18 18:01',
      endTime: '2026-07-18 18:00',
    }, 'minute')).toMatchObject({ valid: false, rangeError: '开始时间不能晚于结束时间' })
  })

  /** 快捷范围在点击时读取当前本地时间，并按精度清除多余单位。 */
  it('生成全部快捷范围', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 6, 18, 9, 30, 45, 987))
    const today = DEFAULT_DATE_TIME_RANGE_PRESETS[0].resolve(new Date(), 'minute')
    const lastHour = DEFAULT_DATE_TIME_RANGE_PRESETS[1].resolve(new Date(), 'second')
    expect(today).toEqual({ startTime: '2026-07-18T00:00', endTime: '2026-07-18T23:59' })
    expect(lastHour).toEqual({ startTime: '2026-07-18T08:30:45', endTime: '2026-07-18T09:30:45' })
    expect(DEFAULT_DATE_TIME_RANGE_PRESETS[2].resolve(new Date(), 'minute')).toEqual({
      startTime: '2026-07-17T09:30',
      endTime: '2026-07-18T09:30',
    })
    expect(DEFAULT_DATE_TIME_RANGE_PRESETS[3].resolve(new Date(), 'minute')).toEqual({
      startTime: '2026-07-11T09:30',
      endTime: '2026-07-18T09:30',
    })
    expect(DEFAULT_DATE_TIME_RANGE_PRESETS[4].resolve(new Date(), 'minute')).toEqual({
      startTime: '2026-06-18T09:30',
      endTime: '2026-07-18T09:30',
    })
  })

  /** 相同端点允许确认，秒精度不得接受分钟字符串。 */
  it('允许零长度范围并区分精度', () => {
    expect(validateDateTimeRangeDraft({
      startTime: '2026-07-18 09:30',
      endTime: '2026-07-18 09:30',
    }, 'minute').valid).toBe(true)
    expect(validateDateTimeRangeDraft({ startTime: '2026-07-18 09:30' }, 'second').valid).toBe(false)
  })
})
