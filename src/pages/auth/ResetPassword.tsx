import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { apiRequest, ApiError } from '../../lib/api'
import { FormError, InputBox, PasswordPage, PRIMARY_BUTTON } from './PasswordCard'

// Where the emailed link lands. Supabase puts a one-time token after the #.
export function ResetPassword() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  // Read once, before the effect below cleans the address bar
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('access_token') ?? '')
  const [expired, setExpired] = useState(!token)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Take the token out of the address bar and the browser's history
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname)
  }, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('Password must be at least 8 characters')
    if (password !== repeat) return setError('The two passwords don’t match')
    setLoading(true)
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: { token, password } })
      logout() // anyone signed in on this browser starts again
      navigate('/login', { replace: true, state: { passwordChanged: true } })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setExpired(true)
      else setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  if (expired) {
    return (
      <PasswordPage title="Link not valid" subtitle="This link has expired or was already used. Ask for a new one.">
        <Link to="/forgot-password" className={PRIMARY_BUTTON}>Send a new link</Link>
        <p className="text-center text-sm font-body">
          <Link to="/login" className="text-brand-text font-semibold">Back to Sign In</Link>
        </p>
      </PasswordPage>
    )
  }

  return (
    <PasswordPage title="New password" subtitle="Choose a password of at least 8 characters.">
      <form onSubmit={save} className="space-y-4">
        <InputBox
          label="New password"
          icon={<Lock size={18} className="text-ink-subtle" />}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={72}
          required
        />
        <InputBox
          label="Repeat it"
          icon={<Lock size={18} className="text-ink-subtle" />}
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          maxLength={72}
          required
        />
        {error && <FormError>{error}</FormError>}
        <button type="submit" disabled={loading} className={PRIMARY_BUTTON}>
          {loading ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </PasswordPage>
  )
}
