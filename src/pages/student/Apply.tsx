import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Check, ChevronRight, Calendar, Users, CheckCircle } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/shared/Toast'
import { submitApplication, getSlots, assignSlotToApplication, getClub, getApplication } from '../../lib/db'
import { APPLICATION_STATUS } from '../../lib/applicationStatus'
import type { InterviewSlot } from '../../lib/db'
import { cn, formatDate } from '../../lib/utils'
import type { Committee } from '../../data/types'

function slotDate(slot: InterviewSlot) {
  return new Date(slot.datetime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function slotTime(slot: InterviewSlot) {
  return new Date(slot.datetime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function Apply() {
  const { clubId } = useParams<{ clubId: string }>()
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const { toast } = useToast()
  const { user } = useAuth()
  const club = getClub(clubId || '')

  // Only upcoming times the club has really opened; with none, there is no interview step
  const [openedAt] = useState(() => Date.now())
  const slots = club
    ? getSlots(club.id)
        .filter((s) => !s.isBooked && Date.parse(s.datetime) > openedAt)
        .sort((x, y) => Date.parse(x.datetime) - Date.parse(y.datetime))
    : []

  const [step, setStep] = useState(0)
  const [selectedCommittee, setSelectedCommittee] = useState<Committee | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<InterviewSlot | null>(null)
  const [success, setSuccess] = useState(false)

  if (!club) {
    return (
      <div className="min-h-[var(--screen-h)] flex items-center justify-center" style={{ background: 'var(--background)' }}>
        <p className={cn('font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Club not found</p>
      </div>
    )
  }

  const handleSubmit = () => {
    if ((hasCommittees && !selectedCommittee) || (slots.length > 0 && !selectedSlot) || !user) return
    try {
      const app = submitApplication({
        studentId: user.id,
        studentName: user.name,
        studentEmail: user.email,
        clubId: club.id,
        committeeId: selectedCommittee?.id ?? '',
        committeeName: selectedCommittee?.name ?? '',
      })
      if (selectedSlot) {
        try { assignSlotToApplication(app.id, selectedSlot.id, user.id) } catch {}
      }
      setSuccess(true)
      toast('Application submitted!', 'success')
    } catch (e: unknown) {
      if ((e as Error).message === 'ALREADY_APPLIED') {
        toast('You already applied to this club!', 'error')
      } else {
        toast('Something went wrong. Please try again.', 'error')
      }
    }
  }

  // A club with no committees takes applications to the club itself
  const hasCommittees = club.committees.length > 0
  const steps = [
    ...(hasCommittees ? (['committee'] as const) : []),
    ...(slots.length > 0 ? (['slot'] as const) : []),
    'confirm' as const,
  ]
  const current = steps[Math.min(step, steps.length - 1)]
  const stepTitles = { committee: 'Choose Committee', slot: 'Pick Interview Slot', confirm: 'Confirm' }
  const canNext = (current === 'committee' && selectedCommittee) || (current === 'slot' && selectedSlot)

  const Confetti = () => {
    const colors = ['#4B2BEE', '#C8F23A', '#FF7A2F', '#DCD5FF', '#15122B']
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="confetti-piece absolute w-2 h-3 rounded-sm"
            style={{
              left: `${Math.random() * 100}%`,
              background: colors[Math.floor(Math.random() * colors.length)],
              animationDelay: `${Math.random() * 1.5}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-[var(--screen-h)] flex flex-col items-center justify-center relative px-6"
        style={{ background: 'var(--background)' }}>
        <Confetti />
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', duration: 0.6 }}
          className="w-24 h-24 rounded-full bg-brand-tint flex items-center justify-center mb-6"
        >
          <CheckCircle size={48} className="text-success" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="text-center">
          <h2 className={cn('text-2xl font-black font-display tracking-wide mb-2', isDark ? 'text-white' : 'text-ink')}>You're in the queue!</h2>
          <p className={cn('text-sm mb-1 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
            Application submitted to <span className="font-semibold text-brand-text">{club.name}</span>
          </p>
          {selectedCommittee && (
            <p className={cn('text-sm font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
              Committee: <span className="font-semibold">{selectedCommittee.name}</span>
            </p>
          )}
          {selectedSlot && (
            <p className={cn('text-sm font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
              Interview: <span className="font-semibold">{slotDate(selectedSlot)} at {slotTime(selectedSlot)}</span>
            </p>
          )}
        </motion.div>
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/student/home')}
          className="mt-8 px-8 py-4 rounded-2xl bg-brand text-white font-bold font-body"
        >
          Back to Home
        </motion.button>
      </div>
    )
  }

  // Say so up front rather than failing after the last step
  const existing = user ? getApplication(user.id, club.id) : undefined
  if (existing) {
    return (
      <div className="min-h-[var(--screen-h)] flex flex-col items-center justify-center px-6 text-center" style={{ background: 'var(--background)' }}>
        <h2 className="text-xl font-black font-display tracking-wide mb-2 text-ink">You've already applied to {club.name}</h2>
        <span className={cn('px-3 py-1 rounded-full text-xs font-bold font-body', APPLICATION_STATUS[existing.status].className)}>
          {APPLICATION_STATUS[existing.status].label}
        </span>
        <button onClick={() => navigate('/student/profile')} className="mt-8 px-8 py-4 rounded-2xl bg-brand text-white font-bold font-body">
          See my applications
        </button>
      </div>
    )
  }

  return (
    // No taller than what is visible (42px is the frame above the page), so the
    // button stays on screen and the step content scrolls instead
    <div className="h-[var(--flow-h)] flex flex-col" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div className={cn('pt-12 pb-4 px-5', isDark ? 'bg-background' : 'bg-background')}>
        <button onClick={() => navigate(-1)} className={cn('w-9 h-9 rounded-full flex items-center justify-center mb-4', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
          <ArrowLeft size={18} className={isDark ? 'text-white' : 'text-ink'} />
        </button>
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${({ Technology: 'from-[#1A3A5C] to-[#2A5E70]', Sports: 'from-[#226B45] to-[#2E7D52]', Academic: 'from-[#4A3870] to-[#7B6EBC]', Community: 'from-[#2A5E70] to-[#3A7CB8]', Media: 'from-[#5C2A3A] to-[#D63B52]', Arts: 'from-[#7B6EBC] to-[#4A3870]', Music: 'from-[#E05030] to-[#C09A28]', Engineering: 'from-border to-brand', Business: 'from-[#1A3A5C] to-border' } as Record<string,string>)[club.category] ?? 'from-brand to-brand-strong'} flex items-center justify-center`}>
            <span className="text-xl select-none">{{ Technology: '💻', Sports: '🏀', Academic: '📚', Community: '🤝', Media: '📸', Arts: '🎨', Music: '🎸', Engineering: '⚙️', Business: '💼' }[club.category] ?? '🎓'}</span>
          </div>
          <div>
            <h1 className={cn('text-lg font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>Apply to {club.name}</h1>
            <p className={cn('text-xs font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Step {step + 1} of {steps.length} — {stepTitles[current]}</p>
          </div>
        </div>

        {/* Progress */}
        <div className="flex gap-1.5">
          {steps.map((name, s) => (
            <div key={name} className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? '#1E1A36' : '#E4E2EC' }}>
              <motion.div
                animate={{ width: step >= s ? '100%' : '0%' }}
                className="h-full rounded-full bg-brand"
                transition={{ duration: 0.3 }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="flex-1 px-5 overflow-y-auto">
        <AnimatePresence mode="wait">
          {current === 'committee' && (
            <motion.div key="step0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className={cn('text-base font-bold font-body mb-4', isDark ? 'text-white' : 'text-ink')}>Which committee interests you?</h2>
              <div className="space-y-3">
                {club.committees.map((cm) => (
                  <motion.button
                    key={cm.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedCommittee(cm)}
                    className={cn(
                      'w-full p-4 rounded-2xl text-left border-2 transition-all',
                      selectedCommittee?.id === cm.id
                        ? 'border-brand bg-brand/5'
                        : isDark ? 'border-surface-2 bg-surface' : 'border-border bg-[#FFFFFF]'
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className={cn('text-sm font-bold font-body', isDark ? 'text-white' : 'text-ink')}>{cm.name}</h3>
                        <p className={cn('text-xs mt-1 leading-relaxed font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{cm.description}</p>
                        {cm.spotsAvailable > 0 && (
                          <div className="flex items-center gap-1 mt-2">
                            <Users size={12} className="text-brand-text" />
                            <span className="text-xs font-semibold font-body text-brand-text">{cm.spotsAvailable} spots available</span>
                          </div>
                        )}
                      </div>
                      {selectedCommittee?.id === cm.id && (
                        <div className="w-5 h-5 rounded-full bg-brand flex items-center justify-center flex-shrink-0 ml-3 mt-0.5">
                          <Check size={12} className="text-white" />
                        </div>
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {current === 'slot' && (
            <motion.div key="step1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className={cn('text-base font-bold font-body mb-4', isDark ? 'text-white' : 'text-ink')}>Choose an interview slot</h2>
              <div className="grid grid-cols-2 gap-3">
                {slots.map((slot) => {
                  const selected = selectedSlot?.id === slot.id
                  return (
                    <motion.button
                      key={slot.id}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedSlot(slot)}
                      className={cn(
                        'p-3 rounded-2xl border-2 transition-all text-left',
                        selected ? 'border-brand bg-brand/5' : isDark ? 'border-surface-2 bg-surface' : 'border-border bg-[#FFFFFF]'
                      )}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <Calendar size={12} className={selected ? 'text-brand-text' : 'text-ink-subtle'} />
                        <span className={cn('text-[10px] font-mono', selected ? 'text-brand-text' : isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                          {slotDate(slot)}
                        </span>
                      </div>
                      <p className={cn('text-sm font-bold font-mono', isDark ? 'text-white' : 'text-ink')}>{slotTime(slot)}</p>
                    </motion.button>
                  )
                })}
              </div>
            </motion.div>
          )}

          {current === 'confirm' && (
            <motion.div key="step2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className={cn('text-base font-bold font-body mb-4', isDark ? 'text-white' : 'text-ink')}>Confirm your application</h2>
              <div className={cn('rounded-2xl p-5 space-y-4', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${({ Technology: 'from-[#1A3A5C] to-[#2A5E70]', Sports: 'from-[#226B45] to-[#2E7D52]', Academic: 'from-[#4A3870] to-[#7B6EBC]', Community: 'from-[#2A5E70] to-[#3A7CB8]', Media: 'from-[#5C2A3A] to-[#D63B52]', Arts: 'from-[#7B6EBC] to-[#4A3870]', Music: 'from-[#E05030] to-[#C09A28]', Engineering: 'from-border to-brand', Business: 'from-[#1A3A5C] to-border' } as Record<string,string>)[club.category] ?? 'from-brand to-brand-strong'} flex items-center justify-center`}>
                    <span className="text-xl select-none">{{ Technology: '💻', Sports: '🏀', Academic: '📚', Community: '🤝', Media: '📸', Arts: '🎨', Music: '🎸', Engineering: '⚙️', Business: '💼' }[club.category] ?? '🎓'}</span>
                  </div>
                  <div>
                    <h3 className={cn('text-sm font-bold font-body', isDark ? 'text-white' : 'text-ink')}>{club.name}</h3>
                    <p className={cn('text-xs font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{club.category}</p>
                  </div>
                </div>
                {(selectedCommittee || selectedSlot) && (
                <div className={cn('border-t pt-4 space-y-3', isDark ? 'border-surface-2' : 'border-border')}>
                  {selectedCommittee && (
                    <div className="flex justify-between text-sm">
                      <span className={cn('font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Committee</span>
                      <span className={cn('font-semibold font-body', isDark ? 'text-white' : 'text-ink')}>{selectedCommittee.name}</span>
                    </div>
                  )}
                  {selectedSlot && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className={cn('font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Interview Date</span>
                        <span className={cn('font-semibold font-body', isDark ? 'text-white' : 'text-ink')}>
                          {new Date(selectedSlot.datetime).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className={cn('font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Interview Time</span>
                        <span className={cn('font-semibold font-body', isDark ? 'text-white' : 'text-ink')}>{slotTime(selectedSlot)}</span>
                      </div>
                    </>
                  )}
                </div>
                )}
              </div>
              <p className={cn('text-xs text-center mt-4 font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
                {selectedSlot
                  ? "By submitting, you confirm you'll attend the interview slot."
                  : 'This club has no interview times listed yet.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer button, clear of the fixed bottom bar */}
      <div className="px-5 pb-24 pt-4">
        {current !== 'confirm' ? (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setStep(step + 1)}
            disabled={!canNext}
            className="w-full py-4 rounded-2xl bg-brand text-white font-bold font-body text-base disabled:opacity-40 flex items-center justify-center gap-2"
          >
            Next
            <ChevronRight size={18} />
          </motion.button>
        ) : (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSubmit}
            className="w-full py-4 rounded-2xl bg-brand text-white font-bold font-body text-base flex items-center justify-center gap-2"
          >
            <CheckCircle size={18} />
            Submit Application
          </motion.button>
        )}
      </div>
    </div>
  )
}
