import { useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import '../styles.css'

export function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const passwordRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return
    setError(null)
    setSubmitting(true)
    const result = await login(username.trim(), password)
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error ?? 'Could not sign in.')
      setPassword('')
      passwordRef.current?.focus()
    }
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit} noValidate>
        <div className="login-brand">
          <span className="brand-mark brand-mark-large" aria-hidden="true">
            <span>A</span>
          </span>
          <span className="login-word">Aurelle</span>
          <span className="login-rule" aria-hidden="true" />
          <span className="login-caption">Your wardrobe is private</span>
        </div>

        <div className="login-fields">
          <label className="login-field">
            <span>Username</span>
            <input
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Your name"
              disabled={submitting}
            />
          </label>

          <label className="login-field">
            <span>Password</span>
            <div className="login-password">
              <input
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                disabled={submitting}
              />
              <button
                type="button"
                className="login-reveal"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => {
                  setShowPassword((current) => !current)
                  passwordRef.current?.focus()
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
        </div>

        {error && (
          <p className="login-error" role="alert">
            <Lock size={13} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        <button
          type="submit"
          className="button button-primary button-large login-submit"
          disabled={submitting || !username.trim() || !password}
        >
          <Sparkles size={16} aria-hidden="true" />
          {submitting ? 'Opening…' : 'Open wardrobe'}
        </button>
      </form>
    </div>
  )
}
