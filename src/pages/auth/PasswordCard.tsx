import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'
import { Logo } from '../../components/shared/Logo'

// Shared look of the "forgot password" and "new password" screens

export function PasswordPage({ title, subtitle, children }: { title: string; subtitle: React.ReactNode; children: React.ReactNode }) {
  const { isDark } = useTheme()
  return (
    <div className="min-h-[var(--screen-h)] flex flex-col" style={{ background: 'var(--background)' }}>
      <div className="h-1 w-full bg-brand" />
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="pt-14 pb-8 px-6 flex flex-col items-center text-center">
        <div className="mb-4">
          <Logo variant="mark" size={56} />
        </div>
        <h1 className={cn('text-3xl font-extrabold font-display tracking-tight', isDark ? 'text-white' : 'text-ink')}>{title}</h1>
        <p className={cn('text-sm mt-2 font-body max-w-[300px] break-words', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{subtitle}</p>
      </motion.div>
      <div className="px-6 pb-8 space-y-4">{children}</div>
    </div>
  )
}

export function InputBox({ label, icon, type, ...input }: { label: string; icon: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const { isDark } = useTheme()
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  return (
    <label className="block">
      <span className="type-label mb-1.5 block">{label}</span>
      <span className={cn('flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(157,140,255,0.35)]', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
        {icon}
        <input
          {...input}
          type={isPassword && show ? 'text' : type}
          className={cn('flex-1 min-w-0 bg-transparent text-sm outline-none font-body', isDark ? 'text-white placeholder:text-ink-muted' : 'text-ink placeholder:text-ink-subtle')}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={16} className="text-ink-subtle" /> : <Eye size={16} className="text-ink-subtle" />}
          </button>
        )}
      </span>
    </label>
  )
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-danger/10 border border-danger/20">
      <AlertCircle size={14} className="text-danger flex-shrink-0" />
      <p className="text-xs text-danger font-body">{children}</p>
    </div>
  )
}

export const PRIMARY_BUTTON =
  'block w-full py-4 rounded-2xl bg-brand text-white text-center font-bold text-base font-body shadow-[0_4px_20px_rgba(75,43,238,0.30)] disabled:opacity-45 hover:bg-brand-strong transition-colors'
