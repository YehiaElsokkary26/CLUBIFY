import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, User, Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { cn, isGucEmail } from '../../lib/utils'
import { Logo } from '../../components/shared/Logo'
import { CheckInbox } from './CheckInbox'
import type { RegisterResult } from '../../context/AuthContext'

export function Signup() {
  const navigate = useNavigate()
  const { registerUser } = useAuth()
  const { isDark } = useTheme()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Set once the API has sent the confirmation email
  const [sentTo, setSentTo] = useState('')

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!isGucEmail(email)) {
      setError('Please use your GUC email (@student.guc.edu.eg or @guc.edu.eg)')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setLoading(true)
    let created: RegisterResult
    try {
      created = await registerUser(name, email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
      return
    }
    setLoading(false)
    if (!created) {
      setError('An account with this email already exists. Sign in instead.')
      return
    }
    if (created === 'check_email') {
      setSentTo(email.trim().toLowerCase())
      return
    }
    const termsAccepted = localStorage.getItem('clubify_terms_accepted') === 'true'
    navigate(termsAccepted ? '/onboarding' : '/terms', termsAccepted ? undefined : { state: { next: '/onboarding' } })
  }

  return (
    <div className="min-h-[var(--screen-h)] flex flex-col" style={{ background: 'var(--background)' }}>
      <div className="h-1 w-full bg-brand" />

      <div className="flex-shrink-0 pt-14 pb-8 px-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center text-center">
          <div className="mb-4">
            <Logo variant="mark" size={56} />
          </div>
          <h1 className={cn('text-3xl font-extrabold font-display tracking-tight', isDark ? 'text-white' : 'text-ink')}>Join Clubify</h1>
          <p className={cn('text-sm mt-1 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Create your GUC student account</p>
        </motion.div>
      </div>

      {sentTo ? <CheckInbox email={sentTo} /> : (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1 px-6 space-y-4">
        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="type-label mb-1.5 block">Full Name</label>
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(157,140,255,0.35)]', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
              <User size={18} className="text-ink-subtle" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Youssef Mahmoud"
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-ink-muted' : 'text-ink placeholder:text-ink-subtle')}
                required
              />
            </div>
          </div>

          <div>
            <label className="type-label mb-1.5 block">GUC Email</label>
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(157,140,255,0.35)]', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
              <Mail size={18} className="text-ink-subtle" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@student.guc.edu.eg"
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-ink-muted' : 'text-ink placeholder:text-ink-subtle')}
                required
              />
            </div>
          </div>

          <div>
            <label className="type-label mb-1.5 block">Password</label>
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(157,140,255,0.35)]', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
              <Lock size={18} className="text-ink-subtle" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-ink-muted' : 'text-ink placeholder:text-ink-subtle')}
                required
              />
              <button type="button" onClick={() => setShowPass(!showPass)}>
                {showPass ? <EyeOff size={16} className="text-ink-subtle" /> : <Eye size={16} className="text-ink-subtle" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-danger/10 border border-danger/20">
              <AlertCircle size={14} className="text-danger flex-shrink-0" />
              <p className="text-xs text-danger font-body">{error}</p>
            </div>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl bg-brand text-white font-bold text-base font-body shadow-[0_4px_20px_rgba(75,43,238,0.30)] disabled:opacity-45 hover:bg-brand-strong transition-colors active:scale-[0.98]"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </motion.button>
        </form>

        <p className={cn('text-center text-sm font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>
          Already have an account?{' '}
          <Link to="/login" className="text-brand-text font-semibold">Sign In</Link>
        </p>
      </motion.div>
      )}
    </div>
  )
}
