/**
 * 示例业务模块类型声明。
 *
 * 该文件用于固定 features 模块内类型的存放约定。当前项目尚无真实业务，
 * 因此只定义模块元信息类型，避免引入虚假的业务模型。
 */
export interface ExampleFeatureMeta {
  /** 模块名称用于文档和调试场景，不参与业务判断。 */
  readonly name: string
}
