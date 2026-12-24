import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MailCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'

// Shown after sign-up when the API needs the email confirmed first
export function CheckInbox({ email }: { email: string }) {
  const { resendVerification } = useAuth()
  const { isDark } = useTheme()
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | string>('idle')

  const resend = async () => {
    setStatus('sending')
    try {
      await resendVerification(email)
      setStatus('sent')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not send the email. Please try again.')
    }
  }

  const failed = !['idle', 'sending', 'sent'].includes(status)

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1 px-6 flex flex-col items-center text-center">
      <div className="w-16 h-16 rounded-full bg-brand-tint flex items-center justify-center mb-5">
        <MailCheck size={30} className="text-brand-text" />
      </div>
      <h2 className={cn('text-2xl font-extrabold font-display tracking-tight', isDark ? 'text-white' : 'text-ink')}>Check your inbox</h2>
      <p className={cn('text-sm mt-2 font-body max-w-[300px]', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
        We sent a confirmation link to <span className="font-semibold text-brand-text break-words">{email}</span>. Open it to finish setting up your account, then sign in.
      </p>
      <p className={cn('text-xs mt-3 font-body max-w-[300px]', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
        If it isn’t there in a minute, check your junk folder.
        {import.meta.env.DEV && ' Running locally? Emails land in Mailpit at localhost:54324.'}
      </p>

      <div className="w-full mt-8 space-y-3">
        <Link to="/login" className="block w-full py-4 rounded-2xl bg-brand text-white font-bold text-base font-body hover:bg-brand-strong transition-colors">
          Go to Sign In
        </Link>
        <button
          type="button"
          onClick={resend}
          disabled={status === 'sending' || status === 'sent'}
          className={cn('w-full py-3 rounded-2xl text-sm font-semibold font-body border-[1.5px] disabled:opacity-60', isDark ? 'border-surface-2 text-ink-subtle' : 'border-border text-ink-muted')}
        >
          {status === 'sending' ? 'Sending…' : status === 'sent' ? 'Sent. Check your inbox again.' : 'Resend the email'}
        </button>
        {failed && <p className="text-xs text-danger font-body">{status}</p>}
      </div>
    </motion.div>
  )
}
