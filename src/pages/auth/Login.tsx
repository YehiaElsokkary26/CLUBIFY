import { useEffect, useState } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { cn, isGucEmail } from '../../lib/utils'
import { Logo } from '../../components/shared/Logo'
import { BACKEND_ENABLED } from '../../lib/backend'
import { ApiError } from '../../lib/api'

export function Login() {
  const navigate = useNavigate()
  const { login, loginAsGuest, loginAsAdmin, resendVerification } = useAuth()
  const [params] = useSearchParams()
  const { isDark } = useTheme()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'student' | 'admin'>('student')
  // Sign-in was refused because the email isn't confirmed yet
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resent, setResent] = useState(false)
  // Back from the confirmation email's link: 'ok' or 'expired'. Read once,
  // before the effect below cleans the address bar.
  const [verified] = useState<'ok' | 'expired' | null>(() => {
    if (params.get('verified') !== '1') return null
    return new URLSearchParams(window.location.hash.slice(1)).get('error') ? 'expired' : 'ok'
  })

  useEffect(() => {
    // Supabase puts its own session tokens after the #. The app doesn't use
    // them, so take them out of the address bar and history right away.
    if (verified) window.history.replaceState(null, '', window.location.pathname)
  }, [verified])

  const resend = async () => {
    try {
      await resendVerification(email)
      setResent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the email. Please try again.')
    }
  }
  const demoEmail = mode === 'student' ? 'youssef.mahmoud@guc.edu.eg' : 'sara.ahmed@guc.edu.eg'

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setUnconfirmed(false)
    setResent(false)
    if (!isGucEmail(email)) {
      setError('Please use your GUC email (@student.guc.edu.eg or @guc.edu.eg)')
      return
    }
    setLoading(true)
    try {
      if (mode === 'admin') {
        const ok = await loginAsAdmin(email, password)
        if (ok) navigate('/admin/feed')
        else setError('Incorrect email or password')
      } else {
        const ok = await login(email, password)
        if (ok) {
          const termsAccepted = localStorage.getItem('clubify_terms_accepted') === 'true'
          const next = localStorage.getItem('clubify_onboarded') === 'true' ? '/student/home' : '/onboarding'
          navigate(termsAccepted ? next : '/terms', termsAccepted ? undefined : { state: { next } })
        } else {
          setError('Incorrect email or password')
        }
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setUnconfirmed(true)
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-[844px] flex flex-col"
      style={{ background: 'var(--background)' }}
    >
      <div className="h-1 w-full bg-brand" />

      {/* Hero */}
      <div className="flex-shrink-0 pt-14 pb-8 px-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center"
        >
          <h1 className="mb-1">
            <Logo size={36} />
          </h1>
          <p className={cn('text-sm mt-1 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
            Your GUC Student Hub
          </p>
        </motion.div>
      </div>

      {/* Mode toggle */}
      <div className="px-6 mb-6">
        <div className={cn('flex p-1 rounded-2xl', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
          {(['student', 'admin'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                'flex-1 py-2.5 rounded-xl text-sm font-semibold font-body transition-all duration-200 capitalize',
                mode === m ? 'bg-brand text-white shadow-sm' : isDark ? 'text-ink-subtle' : 'text-ink-muted'
              )}
            >
              {m === 'student' ? 'Student' : 'Admin'}
            </button>
          ))}
        </div>
      </div>

      {/* Demo credentials card */}
      <motion.div
        key={`demo-${mode}`}
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 mb-2"
      >
        <div className={cn('rounded-2xl px-4 py-3 border border-dashed', isDark ? 'bg-surface border-brand-text/40' : 'bg-brand-tint/40 border-brand/30')}>
          <div className="flex items-center justify-between mb-1.5">
            <span className={cn('text-[10px] font-bold uppercase tracking-wider font-display', 'text-brand-text')}>
              {BACKEND_ENABLED ? 'Demo Account (local)' : 'Demo Mode'}
            </span>
            <button
              type="button"
              onClick={() => {
                setEmail(demoEmail)
                // Offline demo mode takes any password; with the API you type yours
                if (!BACKEND_ENABLED) setPassword('demo')
              }}
              className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border active:scale-95 transition-transform font-body', 'text-brand-text border-brand-text/40')}
            >
              Autofill
            </button>
          </div>
          <div className="space-y-0.5">
            <p className={cn('text-xs font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>
              <span className={cn('font-semibold', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Email: </span>
              {demoEmail}
            </p>
            <p className={cn('text-xs font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>
              <span className={cn('font-semibold', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Password: </span>
              {BACKEND_ENABLED ? 'the DEMO_PASSWORD you chose locally' : 'any password works offline'}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Form */}
      <motion.div
        key={mode}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 px-6 space-y-4"
      >
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email */}
          <div>
            <label className="type-label mb-1.5 block">GUC Email</label>
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(157,140,255,0.35)]', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
              <Mail size={18} className="text-ink-subtle" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'student' ? 'name@student.guc.edu.eg' : 'name@guc.edu.eg'}
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-ink-muted' : 'text-ink placeholder:text-ink-subtle')}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="type-label mb-1.5 block">Password</label>
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(157,140,255,0.35)]', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
              <Lock size={18} className="text-ink-subtle" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-ink-muted' : 'text-ink placeholder:text-ink-subtle')}
                required
              />
              <button type="button" onClick={() => setShowPass(!showPass)}>
                {showPass ? <EyeOff size={16} className="text-ink-subtle" /> : <Eye size={16} className="text-ink-subtle" />}
              </button>
            </div>
          </div>

          {verified && !error && (
            <div className={cn('flex items-center gap-2 px-3 py-2.5 rounded-xl border', verified === 'ok' ? 'bg-success/10 border-success/20' : 'bg-danger/10 border-danger/20')}>
              {verified === 'ok'
                ? <CheckCircle size={14} className="text-success flex-shrink-0" />
                : <AlertCircle size={14} className="text-danger flex-shrink-0" />}
              <p className={cn('text-xs font-body', verified === 'ok' ? 'text-success' : 'text-danger')}>
                {verified === 'ok'
                  ? 'Email confirmed. Sign in to continue.'
                  : 'That link has expired or was already used. If you already confirmed, just sign in.'}
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-danger/10 border border-danger/20">
              <AlertCircle size={14} className="text-danger flex-shrink-0" />
              <p className="text-xs text-danger font-body">
                {error}
                {unconfirmed && (
                  <>
                    {' '}
                    {resent
                      ? <span className="font-semibold">Sent. Check your inbox.</span>
                      : <button type="button" onClick={resend} className="font-semibold underline">Resend the email</button>}
                  </>
                )}
              </p>
            </div>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl bg-brand text-white font-bold text-base font-body shadow-[0_4px_20px_rgba(75,43,238,0.30)] disabled:opacity-45 mt-2 tracking-wide hover:bg-brand-strong transition-colors active:scale-[0.98]"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </motion.button>
        </form>

        <div className="flex items-center gap-3">
          <div className={cn('flex-1 h-px', isDark ? 'bg-surface-2' : 'bg-border')} />
          <span className={cn('text-xs font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>or</span>
          <div className={cn('flex-1 h-px', isDark ? 'bg-surface-2' : 'bg-border')} />
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => { loginAsGuest(); navigate('/student/home') }}
          className={cn('w-full py-4 rounded-2xl font-bold text-base font-body border-[1.5px] transition-all', isDark ? 'border-surface-2 text-ink-muted hover:border-brand hover:text-brand-text' : 'border-border text-ink-muted hover:border-brand hover:text-brand-text hover:bg-brand-tint')}
        >
          Continue as Guest
        </motion.button>

        <p className={cn('text-center text-sm font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>
          Don't have an account?{' '}
          <Link to="/signup" className="text-brand-text font-semibold">Sign Up</Link>
        </p>
      </motion.div>
    </div>
  )
}
