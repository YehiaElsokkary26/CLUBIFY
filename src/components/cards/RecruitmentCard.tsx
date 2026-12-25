import { motion } from 'framer-motion'
import { Calendar, Users, AlertTriangle, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
import { StatusBadge } from '../shared/StatusBadge'
import { cn, formatDateShort } from '../../lib/utils'
import { daysUntil } from '../../lib/discover'
import type { Recruitment } from '../../data/types'

interface RecruitmentCardProps {
  recruitment: Recruitment
  index?: number
}

export function RecruitmentCard({ recruitment, index = 0 }: RecruitmentCardProps) {
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const { deadline, spotsLeft, totalSpots } = recruitment
  const days = deadline ? daysUntil(deadline) : null
  // A "filled" share only makes sense when both numbers are known and agree
  const fillPercent = spotsLeft > 0 && totalSpots >= spotsLeft
    ? Math.round(((totalSpots - spotsLeft) / totalSpots) * 100)
    : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => navigate(`/student/apply/${recruitment.clubId}`)}
      className={cn(
        'rounded-2xl p-4 cursor-pointer border',
        isDark
          ? 'bg-surface border-surface-2'
          : 'bg-[#FFFFFF] border-border',
        'shadow-[0_1px_3px_rgba(21,18,43,0.08)] hover:shadow-[0_4px_12px_rgba(21,18,43,0.10)] transition-shadow'
      )}
    >
      <div className="flex items-start gap-3">
        <img src={recruitment.clubLogo} alt={recruitment.clubName} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <h3 className={cn('text-sm font-bold font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>{recruitment.clubName}</h3>
              <StatusBadge label={recruitment.category} variant="category" category={recruitment.category} className="mt-1" />
            </div>
            <ChevronRight size={16} className={isDark ? 'text-ink-muted' : 'text-ink-subtle'} />
          </div>

          {/* Urgency label */}
          {recruitment.urgencyLabel && (
            <div className="flex items-center gap-1 mt-2 px-2 py-1 rounded-full bg-signal w-fit">
              <AlertTriangle size={12} className="text-ink-fixed" />
              <span className="text-xs font-bold font-body text-ink-fixed">{recruitment.urgencyLabel}</span>
            </div>
          )}

          {/* Spots, only when the club has given a number */}
          {(spotsLeft > 0 || totalSpots > 0) && (
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span className={isDark ? 'text-ink-subtle' : 'text-ink-muted'}>
                  <span className="font-semibold text-brand-text">{spotsLeft || totalSpots}</span> {spotsLeft > 0 ? 'spots left' : 'spots'}
                </span>
                {fillPercent !== null && (
                  <span className={isDark ? 'text-ink-muted' : 'text-ink-subtle'}>{fillPercent}% filled</span>
                )}
              </div>
              {fillPercent !== null && (
                <div className={cn('h-1 rounded-full overflow-hidden', isDark ? 'bg-surface-2' : 'bg-border')}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${fillPercent}%` }}
                    transition={{ delay: index * 0.08 + 0.3, duration: 0.6 }}
                    className="h-full rounded-full"
                    style={{ background: fillPercent > 80 ? 'var(--signal)' : 'var(--brand)' }}
                  />
                </div>
              )}
            </div>
          )}

          <div className={cn('flex items-center gap-3 mt-2 text-xs font-mono', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              Deadline: {deadline ? formatDateShort(deadline) : 'to be announced'}
            </span>
            {days !== null && (
              <span className={cn('font-semibold', days < 0 ? 'text-danger' : days <= 7 ? 'px-2 py-0.5 rounded-full bg-signal text-ink-fixed' : 'text-ink-muted')}>
                {days < 0 ? 'Closed' : days === 0 ? 'Last day' : `${days}d left`}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
