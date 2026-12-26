import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { apiRequest } from '../../lib/api'
import { BACKEND_ENABLED } from '../../lib/backend'
import { isGucEmail } from '../../lib/utils'
import { FormError, InputBox, PasswordPage, PRIMARY_BUTTON } from './PasswordCard'

export function ForgotPassword() {
  const location = useLocation()
  // Carried over from the sign-in form, if something was already typed there
  const [email, setEmail] = useState<string>(location.state?.email ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')

  // Offline there are no real accounts, so there is nothing to reset
  if (!BACKEND_ENABLED) return <Navigate to="/login" replace />

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const address = email.trim().toLowerCase()
    if (!isGucEmail(address)) {
      setError('Please use your GUC email (@student.guc.edu.eg or @guc.edu.eg)')
      return
    }
    setLoading(true)
    try {
      await apiRequest('/auth/forgot-password', { method: 'POST', body: { email: address } })
      setSentTo(address)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (sentTo) {
    return (
      <PasswordPage
        title="Check your inbox"
        subtitle={<>If there’s an account for <span className="font-semibold text-brand-text">{sentTo}</span>, we’ve sent it a link to choose a new password. The link works once.</>}
      >
        <p className="text-xs text-center font-body text-ink-muted">
          Nothing after a minute? Check your junk folder, then ask again.
          {import.meta.env.DEV && ' Running locally? Emails land in Mailpit at localhost:54324.'}
        </p>
        <Link to="/login" className={PRIMARY_BUTTON}>Back to Sign In</Link>
      </PasswordPage>
    )
  }

  return (
    <PasswordPage title="Forgot password?" subtitle="Enter your GUC email and we’ll send you a link to choose a new one.">
      <form onSubmit={send} className="space-y-4">
        <InputBox
          label="GUC Email"
          icon={<Mail size={18} className="text-ink-subtle" />}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@student.guc.edu.eg"
          required
        />
        {error && <FormError>{error}</FormError>}
        <button type="submit" disabled={loading} className={PRIMARY_BUTTON}>
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="text-center text-sm font-body text-ink-muted">
        <Link to="/login" className="text-brand-text font-semibold">Back to Sign In</Link>
      </p>
    </PasswordPage>
  )
}
