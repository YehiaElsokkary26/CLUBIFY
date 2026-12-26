import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/shared/Toast'
import { FormError, InputBox } from '../auth/PasswordCard'

// Asks for the password again before the account is removed for good
export function DeleteAccountSheet({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { deleteAccount } = useAuth()
  const { toast } = useToast()
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const close = () => { if (!loading) onClose() }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await deleteAccount(password)
      navigate('/login', { replace: true })
      toast('Your account was deleted', 'info')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black z-40" onClick={close} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Delete your account"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] max-h-full overflow-y-auto rounded-t-3xl z-50 px-5 pb-8 pt-5 bg-surface"
      >
        <h3 className="text-lg font-bold font-display tracking-wide text-ink">Delete your account?</h3>
        <p className="mt-2 mb-4 text-sm leading-relaxed font-body text-ink-muted">
          This removes your profile, photo, followed clubs, applications, interview booking and saved posts. It can’t be undone.
        </p>
        <form onSubmit={submit} className="space-y-3">
          <InputBox
            label="Your password"
            icon={<Lock size={18} className="text-ink-subtle" />}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <FormError>{error}</FormError>}
          <button type="submit" disabled={loading || !password} className="w-full py-4 rounded-2xl bg-red-600 text-white font-bold text-base font-body disabled:opacity-45">
            {loading ? 'Deleting…' : 'Delete my account'}
          </button>
          <button type="button" onClick={close} disabled={loading} className="w-full py-3 rounded-2xl text-sm font-semibold font-body text-ink-muted">
            Keep my account
          </button>
        </form>
      </motion.div>
    </>
  )
}
