import { useState, type FormEvent, type ReactNode } from 'react'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, LoaderCircle, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

const emailSchema = z.email({ error: 'Enter a valid email address.' }).trim()

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
})

const registrationSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name.').max(100),
    email: emailSchema,
    password: z
      .string()
      .min(12, 'Use at least 12 characters.')
      .regex(/[a-z]/, 'Include a lowercase letter.')
      .regex(/[A-Z]/, 'Include an uppercase letter.')
      .regex(/[0-9]/, 'Include a number.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })
  .transform(({ name, email, password }) => ({ name, email, password }))

const resetSchema = z.object({ email: emailSchema })

function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  return error.issues.reduce<Record<string, string>>((errors, issue) => {
    const field = String(issue.path[0])

    if (!errors[field]) {
      errors[field] = issue.message
    }

    return errors
  }, {})
}

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'An unexpected authentication error occurred.'
}

function returnPathFromState(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return '/dashboard'
  }

  const from = state.from

  if (
    typeof from === 'object' &&
    from !== null &&
    'pathname' in from &&
    typeof from.pathname === 'string' &&
    from.pathname.startsWith('/') &&
    !from.pathname.startsWith('//')
  ) {
    return from.pathname
  }

  return '/dashboard'
}

function AuthFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <Link className="brand auth-brand" to="/" aria-label="SecureScope home">
          <span className="brand-mark"><ShieldCheck size={21} aria-hidden="true" /></span>
          <span>SecureScope</span>
        </Link>

        <div className="auth-panel">
          <div className="auth-panel-copy">
            <div className="eyebrow">{eyebrow}</div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
        </div>

        <div className="auth-footnote">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>Secure access for authorized business accounts.</span>
        </div>
      </div>
    </main>
  )
}

function AuthServiceNotice() {
  const { status, serviceError, refreshSession } = useAuth()
  const [checking, setChecking] = useState(false)

  if (status !== 'unavailable') {
    return null
  }

  async function retryConnection() {
    setChecking(true)
    await refreshSession()
    setChecking(false)
  }

  return (
    <div className="auth-service-notice" role="alert">
      <strong>Authentication service unavailable</strong>
      <span>{serviceError ?? 'The API connection could not be verified.'}</span>
      <button type="button" onClick={retryConnection} disabled={checking}>
        {checking ? 'Checking…' : 'Retry connection'}
      </button>
    </div>
  )
}

function AuthField({
  id,
  label,
  type = 'text',
  autoComplete,
  error,
  minLength,
}: {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  autoComplete: string
  error?: string
  minLength?: number
}) {
  const errorId = `${id}-error`

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        minLength={minLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <span className="field-error" id={errorId}>{error}</span>}
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const formData = new FormData(event.currentTarget)
    const result = loginSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
    })

    if (!result.success) {
      setFieldErrors(fieldErrorsFrom(result.error))
      return
    }

    setSubmitting(true)

    try {
      await login(result.data)
      navigate(returnPathFromState(location.state), { replace: true })
    } catch (error) {
      setFormError(messageFromError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthFrame
      eyebrow="WELCOME BACK"
      title="Sign in to your workspace."
      description="Pick up where your team left off and keep security progress moving."
    >
      <AuthServiceNotice />
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="email"
          label="Work email"
          type="email"
          autoComplete="email"
          error={fieldErrors.email}
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={fieldErrors.password}
        />
        <div className="auth-form-meta">
          <span>Use your SecureScope account credentials.</span>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        {formError && <p className="auth-form-error" role="alert">{formError}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? <LoaderCircle className="spin" size={16} /> : null}
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      </form>
      <p className="auth-switch">
        New to SecureScope? <Link to="/register">Create an account</Link>
      </p>
    </AuthFrame>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [confirmationMessage, setConfirmationMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setConfirmationMessage('')
    setFieldErrors({})

    const formData = new FormData(event.currentTarget)
    const result = registrationSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
    })

    if (!result.success) {
      setFieldErrors(fieldErrorsFrom(result.error))
      return
    }

    setSubmitting(true)

    try {
      const registration = await register(result.data)

      if (registration.message) {
        setConfirmationMessage(registration.message)
      } else {
        setConfirmationMessage(
          'Account request received. Check your email if account confirmation is required.',
        )
      }

      if (registration.authenticated) {
        navigate('/dashboard', { replace: true })
      }
    } catch (error) {
      setFormError(messageFromError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthFrame
      eyebrow="GET STARTED"
      title="Make security progress together."
      description="Create a workspace account for your business. You can invite teammates after setup."
    >
      <AuthServiceNotice />
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="name"
          label="Your name"
          autoComplete="name"
          error={fieldErrors.name}
        />
        <AuthField
          id="email"
          label="Work email"
          type="email"
          autoComplete="email"
          error={fieldErrors.email}
        />
        <AuthField
          id="password"
          label="Create a password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          error={fieldErrors.password}
        />
        <p className="auth-field-hint">At least 12 characters, with uppercase, lowercase, and a number.</p>
        <AuthField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          error={fieldErrors.confirmPassword}
        />
        {formError && <p className="auth-form-error" role="alert">{formError}</p>}
        {confirmationMessage && (
          <p className="auth-form-success" role="status">{confirmationMessage}</p>
        )}
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? <LoaderCircle className="spin" size={16} /> : null}
          {submitting ? 'Creating account…' : 'Create account'}
          {!submitting && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthFrame>
  )
}

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [fieldError, setFieldError] = useState('')
  const [formError, setFormError] = useState('')
  const [confirmationMessage, setConfirmationMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldError('')
    setFormError('')
    setConfirmationMessage('')

    const formData = new FormData(event.currentTarget)
    const result = resetSchema.safeParse({ email: formData.get('email') })

    if (!result.success) {
      setFieldError(result.error.issues[0]?.message ?? 'Enter a valid email address.')
      return
    }

    setSubmitting(true)

    try {
      const message = await requestPasswordReset(result.data.email)
      setConfirmationMessage(
        message ?? 'If an account exists for this address, password reset instructions will be sent.',
      )
    } catch (error) {
      setFormError(messageFromError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthFrame
      eyebrow="ACCOUNT RECOVERY"
      title="Reset your password."
      description="Enter the work email associated with your account and we’ll send next steps."
    >
      <AuthServiceNotice />
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="email"
          label="Work email"
          type="email"
          autoComplete="email"
          error={fieldError}
        />
        {formError && <p className="auth-form-error" role="alert">{formError}</p>}
        {confirmationMessage && (
          <p className="auth-form-success" role="status">{confirmationMessage}</p>
        )}
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? <LoaderCircle className="spin" size={16} /> : null}
          {submitting ? 'Sending instructions…' : 'Send reset instructions'}
          {!submitting && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      </form>
      <p className="auth-switch">
        <Link to="/login"><ArrowLeft size={14} aria-hidden="true" /> Back to sign in</Link>
      </p>
    </AuthFrame>
  )
}

export function AuthServiceUnavailablePage() {
  const { serviceError, refreshSession } = useAuth()
  const [checking, setChecking] = useState(false)

  async function retryConnection() {
    setChecking(true)
    await refreshSession()
    setChecking(false)
  }

  return (
    <main className="auth-page">
      <section className="auth-unavailable">
        <span className="brand-mark"><ShieldCheck size={22} aria-hidden="true" /></span>
        <div className="eyebrow">SECURE WORKSPACE</div>
        <h1>We can’t verify your session yet.</h1>
        <p>{serviceError ?? 'The authentication service is currently unavailable.'}</p>
        <div className="auth-unavailable-actions">
          <button className="button button-primary" type="button" onClick={retryConnection} disabled={checking}>
            {checking ? 'Checking…' : 'Retry connection'}
          </button>
          <Link className="button button-secondary" to="/">Return to SecureScope</Link>
        </div>
      </section>
    </main>
  )
}

export function ProtectedDashboardPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setError('')
    setSigningOut(true)

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (logoutError) {
      setError(messageFromError(logoutError))
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-unavailable">
        <span className="brand-mark"><ShieldCheck size={22} aria-hidden="true" /></span>
        <div className="eyebrow">PROTECTED WORKSPACE</div>
        <h1>Signed in as {user?.email}</h1>
        <p>The authentication route is protected. The security dashboard will be built in a later milestone.</p>
        {error && <p className="auth-form-error" role="alert">{error}</p>}
        <div className="auth-unavailable-actions">
          <button className="button button-primary" type="button" onClick={handleLogout} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          <Link className="button button-secondary" to="/">Return to SecureScope</Link>
        </div>
      </section>
    </main>
  )
}
