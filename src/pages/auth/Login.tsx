import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'

export function Login() {
  const navigate = useNavigate()
  const { login, loginAsGuest, loginAsAdmin } = useAuth()
  const { isDark } = useTheme()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'student' | 'admin'>('student')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.endsWith('@guc.edu.eg')) {
      setError('Please use your GUC email (@guc.edu.eg)')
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
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-[844px] flex flex-col"
      style={{ background: isDark ? '#1C120D' : '#FFF8F3' }}
    >
      {/* Teal accent line */}
      <div className="h-1 w-full bg-gradient-to-r from-[#EA580C] via-[#C99B2E] to-[#1F7A4D]" />

      {/* Hero */}
      <div className="flex-shrink-0 pt-14 pb-8 px-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center"
        >
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#EA580C] to-[#C2410C] flex items-center justify-center shadow-[0_4px_20px_rgba(234,88,12,0.4)] mb-5">
            <span className="text-white text-3xl font-black font-display tracking-widest">C</span>
          </div>
          <h1 className={cn('text-3xl font-black font-display tracking-widest', isDark ? 'text-white' : 'text-[#1C120D]')}>
            CLUBIFY
          </h1>
          <p className={cn('text-sm mt-1 font-body', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>
            Your GUC Student Hub
          </p>
        </motion.div>
      </div>

      {/* Mode toggle */}
      <div className="px-6 mb-6">
        <div className={cn('flex p-1 rounded-2xl', isDark ? 'bg-[#2A201A]' : 'bg-[#FFFFFF] shadow-sm')}>
          {(['student', 'admin'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                'flex-1 py-2.5 rounded-xl text-sm font-semibold font-body transition-all duration-200 capitalize',
                mode === m ? 'bg-[#EA580C] text-white shadow-sm' : isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]'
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
        <div className={cn('rounded-2xl px-4 py-3 border border-dashed', isDark ? 'bg-[#2A201A] border-[#2E9E62]/50' : 'bg-[#1F7A4D]/5 border-[#1F7A4D]/30')}>
          <div className="flex items-center justify-between mb-1.5">
            <span className={cn('text-[10px] font-bold uppercase tracking-wider font-display', isDark ? 'text-[#5CC48C]' : 'text-[#1F7A4D]')}>Demo Account</span>
            <button
              type="button"
              onClick={() => {
                setEmail(mode === 'student' ? 'youssef.mahmoud@guc.edu.eg' : 'sara.ahmed@guc.edu.eg')
                setPassword('demo1234')
              }}
              className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border active:scale-95 transition-transform font-body', isDark ? 'text-[#5CC48C] border-[#2E9E62]/50' : 'text-[#1F7A4D] border-[#1F7A4D]/40')}
            >
              Autofill
            </button>
          </div>
          {mode === 'student' ? (
            <div className="space-y-0.5">
              <p className={cn('text-xs font-body', isDark ? 'text-[#E6CDBD]' : 'text-[#42403C]')}>
                <span className={cn('font-semibold', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>Email: </span>
                youssef.mahmoud@guc.edu.eg
              </p>
              <p className={cn('text-xs font-body', isDark ? 'text-[#E6CDBD]' : 'text-[#42403C]')}>
                <span className={cn('font-semibold', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>Password: </span>
                demo1234
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className={cn('text-xs font-body', isDark ? 'text-[#E6CDBD]' : 'text-[#42403C]')}>
                <span className={cn('font-semibold', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>Email: </span>
                sara.ahmed@guc.edu.eg
              </p>
              <p className={cn('text-xs font-body', isDark ? 'text-[#E6CDBD]' : 'text-[#42403C]')}>
                <span className={cn('font-semibold', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>Password: </span>
                demo1234
              </p>
            </div>
          )}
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
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-[#EA580C] focus-within:shadow-[0_0_0_3px_rgba(251,146,60,0.35)]', isDark ? 'bg-[#2A201A] border-[#362A22]' : 'bg-[#FFFFFF] border-[#F0D8C8]')}>
              <Mail size={18} className="text-[#A8978B]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@guc.edu.eg"
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-[#7A6B61]' : 'text-[#1C120D] placeholder:text-[#A8978B]')}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="type-label mb-1.5 block">Password</label>
            <div className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-[#EA580C] focus-within:shadow-[0_0_0_3px_rgba(251,146,60,0.35)]', isDark ? 'bg-[#2A201A] border-[#362A22]' : 'bg-[#FFFFFF] border-[#F0D8C8]')}>
              <Lock size={18} className="text-[#A8978B]" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={cn('flex-1 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-[#7A6B61]' : 'text-[#1C120D] placeholder:text-[#A8978B]')}
                required
              />
              <button type="button" onClick={() => setShowPass(!showPass)}>
                {showPass ? <EyeOff size={16} className="text-[#A8978B]" /> : <Eye size={16} className="text-[#A8978B]" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#C75A6B]/10 border border-[#C75A6B]/20">
              <AlertCircle size={14} className="text-[#C75A6B] flex-shrink-0" />
              <p className="text-xs text-[#C75A6B] font-body">{error}</p>
            </div>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl bg-[#EA580C] text-white font-bold text-base font-body shadow-[0_4px_20px_rgba(234,88,12,0.30)] disabled:opacity-45 mt-2 tracking-wide hover:bg-[#C2410C] transition-colors active:scale-[0.98]"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </motion.button>
        </form>

        <div className="flex items-center gap-3">
          <div className={cn('flex-1 h-px', isDark ? 'bg-[#362A22]' : 'bg-[#E4E4E7]')} />
          <span className={cn('text-xs font-body', isDark ? 'text-[#7A6B61]' : 'text-[#A8978B]')}>or</span>
          <div className={cn('flex-1 h-px', isDark ? 'bg-[#362A22]' : 'bg-[#E4E4E7]')} />
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => { loginAsGuest(); navigate('/student/home') }}
          className={cn('w-full py-4 rounded-2xl font-bold text-base font-body border-[1.5px] transition-all', isDark ? 'border-[#362A22] text-[#E6CDBD] hover:border-[#EA580C] hover:text-[#C2410C]' : 'border-[#F0D8C8] text-[#5C5650] hover:border-[#EA580C] hover:text-[#C2410C] hover:bg-[#FFEDE0]')}
        >
          Continue as Guest
        </motion.button>

        <p className={cn('text-center text-sm font-body', isDark ? 'text-[#7A6B61]' : 'text-[#7A6B61]')}>
          Don't have an account?{' '}
          <Link to="/signup" className="text-[#C2410C] font-semibold">Sign Up</Link>
        </p>
      </motion.div>
    </div>
  )
}
