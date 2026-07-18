/**
 * 公共日期时间范围选择器交互测试。
 *
 * 测试只观察受控宿主收到的已确认值，确保输入、日历、快捷项和弹层事务不会
 * 通过组件内部状态绕过公开回调。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DateTimeRangePreset, DateTimeRangeValue } from '@/shared/lib/date-time-range'
import { DateTimeRangePicker } from './date-time-range-picker'

/** 受控测试宿主属性。 */
type TestHostProps = {
  /** 初始已确认范围。 */
  initial?: DateTimeRangeValue
  /** 要验证的时间精度。 */
  precision?: 'minute' | 'second'
  /** 自定义快捷范围。 */
  presets?: readonly DateTimeRangePreset[]
  /** 是否禁用完整控件。 */
  disabled?: boolean
}

/** 渲染受控宿主并显示最后一次已确认范围。 */
function TestHost(props: TestHostProps) {
  const [value, setValue] = useState<DateTimeRangeValue>(props.initial ?? {})
  return (
    <>
      <DateTimeRangePicker
        id="test-range"
        aria-label="调用时间"
        value={value}
        precision={props.precision}
        presets={props.presets}
        disabled={props.disabled}
        onValueChange={setValue}
      />
      <output aria-label="已确认范围">{JSON.stringify(value)}</output>
      <button type="button">页面外部</button>
      <button type="button" onClick={() => setValue({})}>外部重置</button>
    </>
  )
}

/** 暴露运行时精度切换，固定有效草稿的重新格式化行为。 */
function PrecisionSwitchHost() {
  const [precision, setPrecision] = useState<'minute' | 'second'>('minute')
  const [value, setValue] = useState<DateTimeRangeValue>({
    startTime: '2026-07-18T09:30',
  })
  return (
    <>
      <DateTimeRangePicker
        aria-label="切换精度时间"
        value={value}
        precision={precision}
        onValueChange={setValue}
      />
      <button type="button" onClick={() => setPrecision('second')}>秒精度</button>
      <output aria-label="切换后的范围">{JSON.stringify(value)}</output>
    </>
  )
}

/** 为当前用例固定响应式断点结果。 */
function stubMatchMedia(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
    matches,
    media: '(min-width: 1024px)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

describe('DateTimeRangePicker', () => {
  beforeEach(() => stubMatchMedia(false))

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  /** 双端字段可直接编辑，但确定前不得更新外部值。 */
  it('编辑后只在确定时提交完整范围', async () => {
    const user = userEvent.setup()
    render(<TestHost />)
    const start = screen.getByRole('textbox', { name: '调用时间开始' })
    const end = screen.getByRole('textbox', { name: '调用时间结束' })
    await user.type(start, '2026-07-18 09:30')
    await user.type(end, '2026-07-18 18:00')
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent('{}')
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent(
      '{"startTime":"2026-07-18T09:30","endTime":"2026-07-18T18:00"}',
    )
  })

  /** 取消必须丢弃草稿，开放区间必须允许确认。 */
  it('取消草稿并允许仅开始时间', async () => {
    const user = userEvent.setup()
    render(<TestHost initial={{ startTime: '2026-07-18T08:00' }} />)
    const start = screen.getByRole('textbox', { name: '调用时间开始' })
    await user.clear(start)
    await user.type(start, '2026-07-18 09:30')
    await user.click(screen.getByRole('button', { name: '取消时间范围' }))
    expect(start).toHaveValue('2026-07-18 08:00')
    expect(start).toHaveFocus()
    expect(screen.queryByLabelText('调用时间选择器')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '打开调用时间选择器' }))
    expect(screen.getByLabelText('调用时间选择器')).toBeInTheDocument()
    await user.clear(start)
    await user.type(start, '2026-07-18 10:00')
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent(
      '{"startTime":"2026-07-18T10:00"}',
    )
  })

  /** 非法范围阻止确认并提供中文错误。 */
  it('拒绝开始晚于结束的范围', async () => {
    const user = userEvent.setup()
    render(<TestHost />)
    await user.type(screen.getByRole('textbox', { name: '调用时间开始' }), '2026-07-18 18:01')
    await user.type(screen.getByRole('textbox', { name: '调用时间结束' }), '2026-07-18 18:00')
    expect(screen.getByText('开始时间不能晚于结束时间')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '确定时间范围' })).toBeDisabled()
  })

  /** 只填写结束端点时仍必须提交开放区间。 */
  it('允许仅结束时间', async () => {
    const user = userEvent.setup()
    render(<TestHost />)
    await user.type(screen.getByRole('textbox', { name: '调用时间结束' }), '2026-07-18 18:00')
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent(
      '{"endTime":"2026-07-18T18:00"}',
    )
  })

  /** 日历首次选择双端时应用明确的日首和日尾时间。 */
  it('日历选择使用默认双端时间', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 6, 18, 9, 30))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<TestHost />)
    await user.click(screen.getByRole('textbox', { name: '调用时间开始' }))
    const startDay = document.querySelector<HTMLButtonElement>('button[data-day="2026/7/18"]')
    if (!startDay) throw new Error('缺少 2026-07-18 日历按钮')
    await user.click(startDay)
    const endDay = document.querySelector<HTMLButtonElement>('button[data-day="2026/7/20"]')
    if (!endDay) throw new Error('缺少 2026-07-20 日历按钮')
    await user.click(endDay)
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent(
      '{"startTime":"2026-07-18T00:00","endTime":"2026-07-20T23:59"}',
    )
  })

  /** 点击外部取消草稿，清空只有在确定后才提交。 */
  it('点击外部回滚且清空经确定提交', async () => {
    const user = userEvent.setup()
    render(<TestHost initial={{ startTime: '2026-07-18T08:00' }} />)
    const start = screen.getByRole('textbox', { name: '调用时间开始' })
    await user.clear(start)
    await user.type(start, '2026-07-18 09:00')
    await user.click(screen.getByRole('button', { name: '页面外部' }))
    expect(start).toHaveValue('2026-07-18 08:00')
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent('2026-07-18T08:00')

    await user.click(screen.getByRole('button', { name: '打开调用时间选择器' }))
    await user.click(screen.getByRole('button', { name: '清空时间范围' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent('2026-07-18T08:00')
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent('{}')
  })

  /** 关闭期间的外部值变化必须立即成为下一次打开的基线。 */
  it('同步关闭期间的外部重置', async () => {
    const user = userEvent.setup()
    render(<TestHost initial={{ startTime: '2026-07-18T08:00' }} />)
    await user.click(screen.getByRole('button', { name: '外部重置' }))
    const start = screen.getByRole('textbox', { name: '调用时间开始' })
    expect(start).toHaveValue('')
    await user.click(start)
    expect(start).toHaveValue('')
  })

  /** 秒精度直接编辑必须保留秒并清除毫秒。 */
  it('支持秒精度', async () => {
    const user = userEvent.setup()
    render(<TestHost precision="second" />)
    await user.type(screen.getByRole('textbox', { name: '调用时间开始' }), '2026-07-18 09:30:45')
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent('2026-07-18T09:30:45')
  })

  /** 运行时切换精度时，有效值重格式化，无效值不得被替换。 */
  it('切换精度后重新格式化有效值', async () => {
    const user = userEvent.setup()
    render(<PrecisionSwitchHost />)
    const start = screen.getByRole('textbox', { name: '切换精度时间开始' })
    await user.click(screen.getByRole('button', { name: '秒精度' }))
    expect(start).toHaveValue('2026-07-18 09:30:00')
    await user.click(screen.getByRole('button', { name: '打开切换精度时间选择器' }))
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(screen.getByLabelText('切换后的范围')).toHaveTextContent('2026-07-18T09:30:00')
  })

  /** 快捷项只更新草稿，Escape 必须取消。 */
  it('快捷范围经确定提交且 Escape 取消', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 6, 18, 9, 30))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<TestHost />)
    await user.click(screen.getByRole('textbox', { name: '调用时间开始' }))
    await user.click(screen.getByRole('button', { name: '最近 1 小时' }))
    expect(screen.getByLabelText('已确认范围')).toHaveTextContent('{}')
    await user.keyboard('{Escape}')
    expect(screen.getByRole('textbox', { name: '调用时间开始' })).toHaveValue('')
  })

  /** 桌面断点必须渲染双月，窄屏基线只渲染单月。 */
  it('按视口切换日历月份数', async () => {
    stubMatchMedia(true)
    const user = userEvent.setup()
    render(<TestHost />)
    await user.click(screen.getByRole('textbox', { name: '调用时间开始' }))
    expect(screen.getAllByRole('grid')).toHaveLength(2)
  })

  /** 范围字段在小屏占满容器，桌面不得横跨整个筛选面板。 */
  it('限制范围字段的桌面最大宽度', () => {
    render(<TestHost />)
    const start = screen.getByRole('textbox', { name: '调用时间开始' })
    expect(start.closest('[data-slot="input-group"]')).toHaveClass('max-w-2xl')
  })

  /** 禁用态阻止编辑和打开，自定义空快捷项隐藏快捷区。 */
  it('支持禁用态和隐藏快捷范围', async () => {
    const user = userEvent.setup()
    const view = render(<TestHost disabled />)
    expect(screen.getByRole('textbox', { name: '调用时间开始' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '打开调用时间选择器' })).toBeDisabled()
    view.unmount()

    render(<TestHost presets={[]} />)
    await user.click(screen.getByRole('textbox', { name: '调用时间开始' }))
    expect(screen.queryByRole('button', { name: '今天' })).not.toBeInTheDocument()
  })

  /** 点击确定必须只提交一次，并在焦点恢复后保持关闭。 */
  it('每次确定只提交一次', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <DateTimeRangePicker
        aria-label="单次提交时间"
        value={{}}
        onValueChange={onValueChange}
      />,
    )
    await user.type(screen.getByRole('textbox', { name: '单次提交时间开始' }), '2026-07-18 09:30')
    await user.click(screen.getByRole('button', { name: '确定时间范围' }))
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenCalledWith({ startTime: '2026-07-18T09:30' })
    expect(screen.queryByLabelText('单次提交时间选择器')).not.toBeInTheDocument()
  })
})
