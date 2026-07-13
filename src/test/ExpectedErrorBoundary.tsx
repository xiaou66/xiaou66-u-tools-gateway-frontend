/**
 * 测试专用错误边界。
 *
 * 页面边界测试用它观察异步加载失败最终抛给 React 的错误类型与固定消息，
 * 避免断言页面内部状态或依赖控制台输出。
 */
import { Component, type ReactNode } from 'react'

/** 测试错误边界属性。 */
export type ExpectedErrorBoundaryProps = {
  /** 被观察的页面树。 */
  children: ReactNode
}

/** 测试错误边界状态。 */
type ExpectedErrorBoundaryState = {
  /** 页面抛出的边界错误。 */
  error: Error | null
}

/** 把页面边界错误转换为稳定的测试可见文本。 */
export class ExpectedErrorBoundary extends Component<ExpectedErrorBoundaryProps, ExpectedErrorBoundaryState> {
  /** 初始状态不包含错误。 */
  state: ExpectedErrorBoundaryState = { error: null }

  /** 捕获页面渲染期间抛出的明确边界错误。 */
  static getDerivedStateFromError(error: Error): ExpectedErrorBoundaryState {
    return { error }
  }

  /** 错误发生后展示类型与消息，否则继续渲染页面。 */
  render() {
    if (this.state.error) {
      return <p>{this.state.error.name}:{this.state.error.message}</p>
    }
    return this.props.children
  }
}
