import { cn } from '../../lib/utils'
import type { ClubCategory } from '../../data/types'

const categoryColors: Record<ClubCategory, string> = {
  Media:      'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  Business:   'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  Academic:   'bg-slate-200 text-slate-800 dark:bg-slate-700/50 dark:text-slate-200',
  Arts:       'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  Sports:     'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  Community:  'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  Technology: 'bg-brand/10 text-brand-text dark:bg-brand/20 dark:text-brand-text',
}

interface StatusBadgeProps {
  label: string
  variant?: 'category' | 'recruiting' | 'closed' | 'success' | 'warning'
  category?: ClubCategory
  className?: string
}

export function StatusBadge({ label, variant = 'category', category, className }: StatusBadgeProps) {
  const baseClass = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-display tracking-wider uppercase'

  if (variant === 'category' && category) {
    return <span className={cn(baseClass, categoryColors[category], className)}>{label}</span>
  }

  if (variant === 'recruiting') {
    return (
      <span className={cn(baseClass, 'bg-signal text-ink-fixed', className)}>
        <span className="w-1.5 h-1.5 rounded-full bg-ink-fixed pulse-dot" />
        {label}
      </span>
    )
  }

  if (variant === 'closed') {
    return (
      <span className={cn(baseClass, 'bg-danger/10 text-danger dark:bg-danger/20', className)}>
        <span className="w-1.5 h-1.5 rounded-full bg-danger" />
        {label}
      </span>
    )
  }

  if (variant === 'success') {
    return <span className={cn(baseClass, 'bg-success/10 text-success', className)}>{label}</span>
  }

  if (variant === 'warning') {
    return <span className={cn(baseClass, 'bg-signal-tint text-ink', className)}>{label}</span>
  }

  return <span className={cn(baseClass, className)}>{label}</span>
}
