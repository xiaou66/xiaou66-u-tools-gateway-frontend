/**
 * AI 网关管理后台登录页。
 *
 * 该页面作为系统访问入口，负责呈现登录表单、执行前端边界校验，并为后续
 * 接入真实认证接口保留稳定调用边界。当前实现使用开发态 token 完成控制台
 * 路由联通，真实认证接入时只需要替换登录请求。
 */
import type { ChangeEvent, FormEvent } from 'react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ShieldCheck } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { DEV_LOGIN_TOKEN, setToken } from '@/shared/api/token'
import './LoginPage.css'

const USERNAME_MIN_LENGTH = 3
const USERNAME_MAX_LENGTH = 32
const PASSWORD_MIN_LENGTH = 6
const PASSWORD_MAX_LENGTH = 64
const LOGIN_DELAY_MS = 450

type FieldErrors = {
  username?: string
  password?: string
}

type LoginForm = {
  username: string
  password: string
}

type LoginResult = {
  ok: boolean
  message: string
}

type LoginFieldProps = {
  id: keyof LoginForm
  label: string
  type?: 'text' | 'password'
  autoComplete: string
  value: string
  error?: string
  onChange: (fieldName: keyof LoginForm, value: string) => void
}

/**
 * 登录页主组件。
 *
 * 页面组件只负责组合信息区与表单区，具体表单交互下沉到子组件，避免入口
 * 组件承担过多状态细节。
 */
export function LoginPage() {
  return (
    <main className="login-page">
      <IntroSection />
      <LoginFormPanel />
    </main>
  )
}

/**
 * 系统信息区。
 *
 * 该区域提供后台入口的身份识别和能力边界，不承载可点击业务操作，避免
 * 干扰用户完成登录。
 */
function IntroSection() {
  return (
    <section className="login-page__intro" aria-labelledby="login-system-title">
      <div className="login-page__brand-mark" aria-hidden="true">
        <ShieldCheck size={24} strokeWidth={1.8} />
      </div>
      <p className="login-page__eyebrow">AI Gateway Console</p>
      <h1 id="login-system-title">AI 网关管理后台</h1>
      <p className="login-page__summary">
        统一管理模型接入、调用策略与访问边界，让内部服务以稳定方式使用 AI 能力。
      </p>
      <dl className="login-page__metrics" aria-label="系统能力摘要">
        <MetricItem title="接入" description="多模型统一入口" />
        <MetricItem title="策略" description="集中化权限控制" />
        <MetricItem title="审计" description="调用链路可追踪" />
      </dl>
    </section>
  )
}

/**
 * 能力摘要项。
 *
 * 使用独立组件可以让摘要结构保持一致，后续调整文案或数量时不影响表单
 * 区域逻辑。
 */
function MetricItem({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <dt>{title}</dt>
      <dd>{description}</dd>
    </div>
  )
}

/**
 * 登录表单区。
 *
 * 该组件集中管理当前页面可确定的输入边界和交互状态，真实认证、会话持久化
 * 与跳转策略保留给后续业务层接入，避免静态前端提前固化后端协议。
 */
function LoginFormPanel() {
  const navigate = useNavigate()
  const [form, setForm] = useState<LoginForm>({ username: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formMessage, setFormMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoginSuccessful, setIsLoginSuccessful] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validateLoginForm(form)
    setFieldErrors(nextErrors)
    setFormMessage('')
    setIsLoginSuccessful(false)

    if (hasFieldErrors(nextErrors)) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await login(form)

      if (!result.ok) {
        setFormMessage(result.message)
        return
      }

      setToken(DEV_LOGIN_TOKEN)
      setIsLoginSuccessful(true)
      setFormMessage('登录成功，正在进入控制台。')
      navigate('/console/projects')
    } catch {
      setFormMessage('登录服务暂时不可用，请稍后重试。')
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = (fieldName: keyof LoginForm, value: string) => {
    setForm((current) => ({ ...current, [fieldName]: value }))
    setFieldErrors((current) => ({ ...current, [fieldName]: undefined }))
  }

  return (
    <section className="login-page__panel" aria-labelledby="login-form-title">
      <PanelHeading />
      <FormAlert message={formMessage} isSuccessful={isLoginSuccessful} />
      <form className="login-page__form" noValidate onSubmit={handleSubmit}>
        <LoginField
          id="username"
          label="用户名"
          autoComplete="username"
          value={form.username}
          error={fieldErrors.username}
          onChange={updateField}
        />
        <LoginField
          id="password"
          label="密码"
          type="password"
          autoComplete="current-password"
          value={form.password}
          error={fieldErrors.password}
          onChange={updateField}
        />
        <Button
          className="login-page__submit"
          size="lg"
          type="submit"
          disabled={isSubmitting || isLoginSuccessful}
        >
          {isSubmitting ? '登录中...' : '登录'}
        </Button>
      </form>
    </section>
  )
}

/**
 * 表单标题区。
 *
 * 标题与表单状态分离，便于后续调整入口文案时不触碰提交逻辑。
 */
function PanelHeading() {
  return (
    <div className="login-page__panel-heading">
      <p className="login-page__panel-kicker">安全访问</p>
      <h2 id="login-form-title">登录后台</h2>
    </div>
  )
}

/**
 * 登录结果提示。
 *
 * 成功与失败共用顶部提示区域，避免在字段下方暴露账号存在性等认证细节。
 */
function FormAlert({ message, isSuccessful }: { message: string; isSuccessful: boolean }) {
  if (!message) {
    return null
  }

  return (
    <Alert className="login-page__alert" variant={isSuccessful ? 'default' : 'destructive'}>
      <AlertTitle>{isSuccessful ? '登录成功' : '登录失败'}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

/**
 * 登录字段控件。
 *
 * 字段组件统一处理 `label`、可访问性属性与字段级错误，避免用户名和密码
 * 输入区域出现重复但不一致的标记。
 */
function LoginField({
  id,
  label,
  type = 'text',
  autoComplete,
  value,
  error,
  onChange,
}: LoginFieldProps) {
  const errorId = `${id}-error`
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(id, event.target.value)
  }

  return (
    <div className="login-page__field">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        value={value}
        onChange={handleChange}
      />
      {error ? (
        <p id={errorId} className="login-page__field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * 校验登录表单。
 *
 * 这里只校验前端可以独立确认的长度边界。账号存在性、密码正确性和风控
 * 策略必须由真实认证服务判断，避免静态前端提前暴露或固化安全规则。
 */
function validateLoginForm(form: LoginForm): FieldErrors {
  const errors: FieldErrors = {}
  const username = form.username.trim()

  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    errors.username = `用户名长度需为 ${USERNAME_MIN_LENGTH}-${USERNAME_MAX_LENGTH} 位。`
  }

  if (form.password.length < PASSWORD_MIN_LENGTH || form.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `密码长度需为 ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} 位。`
  }

  return errors
}

/**
 * 判断字段错误集合是否包含错误。
 *
 * 独立封装该判断可以让提交流程保持扁平，避免表单提交处理函数继续增加
 * 嵌套分支。
 */
function hasFieldErrors(errors: FieldErrors): boolean {
  return Boolean(errors.username || errors.password)
}

/**
 * 预留登录接口。
 *
 * 当前项目没有认证服务，该函数以异步边界模拟真实登录调用。后续接入后端时，
 * 应保持调用方只依赖 `LoginResult`，并在这里替换为真实 HTTP 请求。
 */
async function login(form: LoginForm): Promise<LoginResult> {
  await wait(LOGIN_DELAY_MS)

  if (form.username.trim().toLowerCase() === 'error') {
    return {
      ok: false,
      message: '用户名或密码错误，请检查后重试。',
    }
  }

  return {
    ok: true,
    message: '登录成功。',
  }
}

/**
 * 模拟认证请求耗时。
 *
 * 该延迟只用于表现提交中的禁用状态，接入真实 API 后应删除该函数和调用。
 */
function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs)
  })
}
