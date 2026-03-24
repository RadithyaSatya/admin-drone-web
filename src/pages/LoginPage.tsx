import { useState } from 'react'
import type { ComponentType, FormEvent, SVGProps } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../lib/api'

type InputFieldProps = {
  id: string
  label: string
  type?: 'text' | 'password'
  value: string
  placeholder: string
  autoComplete: string
  disabled?: boolean
  onChange: (value: string) => void
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

function UserIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        d="M15 19v-1a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3v1"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 8v6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22 11h-6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function LockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <rect
        x="4"
        y="11"
        width="16"
        height="9"
        rx="2"
        strokeWidth="1.8"
      />
      <path
        d="M8 11V8a4 4 0 1 1 8 0v3"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function InputField({
  id,
  label,
  type = 'text',
  value,
  placeholder,
  autoComplete,
  disabled,
  onChange,
  icon: Icon,
}: InputFieldProps) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-2 block text-sm font-medium text-slate-200">
        {label}
      </span>
      <div className="group relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 transition-colors duration-200 group-focus-within:text-sky-300">
          <Icon className="h-5 w-5" />
        </span>
        <input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 pl-12 pr-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 hover:border-sky-400/30 focus:border-sky-400/60 focus:bg-slate-950/70 focus:ring-4 focus:ring-sky-400/10 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>
    </label>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState(
    () => localStorage.getItem('xflight_remembered_username') ?? '',
  )
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rememberMe, setRememberMe] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedUsername = username.trim()

    if (!trimmedUsername || !password) {
      setError('Username and password are required')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: trimmedUsername,
          password,
        }),
      })

      const data = (await response.json().catch(() => null)) as
        | { token?: string; message?: string; error?: string }
        | null

      if (!response.ok) {
        if (response.status === 400) {
          setError(data?.message || data?.error || 'Please fill in all fields')
        } else if (response.status === 401) {
          setError('Invalid username or password')
        } else if (response.status >= 500) {
          setError('Server error, please try again')
        } else {
          setError(data?.message || data?.error || 'Login failed')
        }
        return
      }

      if (!data?.token) {
        setError('Login failed')
        return
      }

      localStorage.setItem('xflight_token', data.token)

      if (rememberMe) {
        localStorage.setItem('xflight_remembered_username', trimmedUsername)
      } else {
        localStorage.removeItem('xflight_remembered_username')
      }

      navigate('/dashboard', { replace: true })
    } catch {
      setError('Unable to connect. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-8 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.18),_transparent_30%),linear-gradient(135deg,_#020617_0%,_#0b1120_40%,_#0f172a_68%,_#1d4ed8_100%)]" />
      <div className="absolute -left-24 top-16 h-72 w-72 animate-pulse rounded-full bg-sky-500/20 blur-3xl" />
      <div className="absolute -right-20 bottom-10 h-80 w-80 animate-pulse rounded-full bg-blue-700/20 blur-3xl [animation-delay:1200ms]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:72px_72px] opacity-10" />

      <div className="relative w-full max-w-md">
        <div className="absolute inset-0 rounded-[28px] bg-sky-400/10 blur-2xl" />

        <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-white/10 p-8 shadow-[0_24px_80px_rgba(2,6,23,0.65)] backdrop-blur-2xl sm:p-10">
          <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/70 to-transparent" />

          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/20 bg-sky-400/10 shadow-[0_0_40px_rgba(56,189,248,0.18)]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                className="h-7 w-7 text-sky-300"
                aria-hidden="true"
              >
                <path
                  d="M3 14.5 21 6l-6.5 12-2.8-4.2L7.5 17l1.2-4.7L3 14.5Z"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-sky-300/80">
              Secure Access Node
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[0.18em] text-white">
              XFlight
            </h1>
            <p className="mt-3 text-sm text-slate-300">
              UAV Control Dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <InputField
              id="username"
              label="Username"
              value={username}
              placeholder="Enter username or email"
              autoComplete="username"
              disabled={loading}
              onChange={setUsername}
              icon={UserIcon}
            />

            <InputField
              id="password"
              label="Password"
              type="password"
              value={password}
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={loading}
              onChange={setPassword}
              icon={LockIcon}
            />

            <div className="flex items-center justify-between gap-4">
              <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  disabled={loading}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-slate-950/50 text-sky-400 focus:ring-2 focus:ring-sky-400/30 focus:ring-offset-0"
                />
                <span>Remember me</span>
              </label>
              <span className="text-xs uppercase tracking-[0.28em] text-slate-500">
                Admin Only
              </span>
            </div>

            <div
              className={`min-h-6 text-sm transition-all duration-200 ${
                error ? 'text-rose-300 opacity-100' : 'opacity-0'
              }`}
              aria-live="polite"
            >
              {error || 'placeholder'}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group inline-flex h-12 w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600 px-5 text-sm font-semibold text-slate-950 shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_rgba(56,189,248,0.28)] focus:outline-none focus:ring-4 focus:ring-sky-300/20 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-slate-950/30 border-t-slate-950 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Login</span>
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  >
                    <path
                      d="M4.167 10h11.666M10 4.167 15.833 10 10 15.833"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-3 text-xs uppercase tracking-[0.3em] text-slate-500">
            <span className="h-px w-10 bg-white/10" />
            <span>Flight Systems Access</span>
            <span className="h-px w-10 bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  )
}
