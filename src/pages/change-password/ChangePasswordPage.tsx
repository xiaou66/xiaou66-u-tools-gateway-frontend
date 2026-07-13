/**
 * 控制台强制修改密码页。
 *
 * 该页面适用于首次登录或管理员重置密码后的受限会话，只提交当前密码与新
 * 密码；完整弱密码规则仍由后端执行，客户端仅校验可确定的输入边界。
 */
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { KeyRound } from 'lucide-react'
import { useNavigate } from 'react-router'
import { firstAccessiblePath } from '@/features/auth/permissions'
import { useAuth } from '@/features/auth/useAuth'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import '../login/LoginPage.css'

const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_LENGTH = 32

/** 改密表单字段。 */
type ChangePasswordForm = {
  /** 用于验证当前操作者的原密码。 */
  currentPassword: string
  /** 需要保存的新密码。 */
  newPassword: string
}

/** 改密表单错误。 */
type ChangePasswordErrors = Partial<Record<keyof ChangePasswordForm, string>>

/** 强制改密页面入口。 */
export function ChangePasswordPage() {
  const navigate = useNavigate()
  const { changePassword, identity } = useAuth()
  const [form, setForm] = useState<ChangePasswordForm>({ currentPassword: '', newPassword: '' })
  const [errors, setErrors] = useState<ChangePasswordErrors>({})
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField = (field: keyof ChangePasswordForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateChangePassword(form)
    setErrors(nextErrors)
    setMessage('')
    if (nextErrors.currentPassword || nextErrors.newPassword) {
      return
    }

    setIsSubmitting(true)
    try {
      await changePassword(form)
      navigate(firstAccessiblePath(identity?.permissions ?? []), { replace: true })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '修改密码失败')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-page__intro" aria-labelledby="change-password-title">
        <div className="login-page__brand-mark" aria-hidden="true">
          <KeyRound size={24} strokeWidth={1.8} />
        </div>
        <p className="login-page__eyebrow">Account Security</p>
        <h1 id="change-password-title">设置正式密码</h1>
        <p className="login-page__summary">完成密码修改后，系统将按当前权限开放对应的管理入口。</p>
      </section>
      <section className="login-page__panel" aria-labelledby="change-password-form-title">
        <div className="login-page__panel-heading">
          <p className="login-page__panel-kicker">首次登录保护</p>
          <h2 id="change-password-form-title">修改密码</h2>
        </div>
        {message ? (
          <Alert className="login-page__alert" variant="destructive">
            <AlertTitle>修改失败</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        ) : null}
        <form className="login-page__form" noValidate onSubmit={handleSubmit}>
          <PasswordField
            id="currentPassword"
            label="当前密码"
            autoComplete="current-password"
            value={form.currentPassword}
            error={errors.currentPassword}
            onChange={updateField}
          />
          <PasswordField
            id="newPassword"
            label="新密码"
            autoComplete="new-password"
            value={form.newPassword}
            error={errors.newPassword}
            onChange={updateField}
          />
          <Button className="login-page__submit" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? '修改中...' : '修改密码'}
          </Button>
        </form>
      </section>
    </main>
  )
}

/** 密码字段参数。 */
type PasswordFieldProps = {
  /** 字段标识。 */
  id: keyof ChangePasswordForm
  /** 中文字段名。 */
  label: string
  /** 浏览器密码管理器提示。 */
  autoComplete: string
  /** 当前输入值。 */
  value: string
  /** 可选字段错误。 */
  error?: string
  /** 输入变更回调。 */
  onChange: (field: keyof ChangePasswordForm, value: string) => void
}

/** 渲染具有一致错误语义的密码字段。 */
function PasswordField({ id, label, autoComplete, value, error, onChange }: PasswordFieldProps) {
  const errorId = `${id}-error`
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => onChange(id, event.target.value)
  return (
    <div className="login-page__field">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        autoComplete={autoComplete}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={handleChange}
      />
      {error ? <p id={errorId} className="login-page__field-error">{error}</p> : null}
    </div>
  )
}

/** 校验当前密码必填及新密码 8 到 32 个字符边界。 */
function validateChangePassword(form: ChangePasswordForm): ChangePasswordErrors {
  const errors: ChangePasswordErrors = {}
  if (!form.currentPassword) {
    errors.currentPassword = '请输入当前密码。'
  }
  if (form.newPassword.length < PASSWORD_MIN_LENGTH || form.newPassword.length > PASSWORD_MAX_LENGTH) {
    errors.newPassword = `新密码长度需为 ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} 位。`
  }
  return errors
}
