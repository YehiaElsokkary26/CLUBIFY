import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Sparkles } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { getClubs } from '../../lib/db'
import { cn } from '../../lib/utils'
import { ClubLogo } from '../../components/shared/ClubLogo'

type Interest = string

const interests: Interest[] = ['Technology', 'Business', 'Media', 'Arts', 'Sports', 'Community', 'Academic', 'Volunteering']
const activityLevels = ['Very active (4+ events/month)', 'Moderately active (2-3/month)', 'Casual (once a month)', 'Just browsing']
const goals = ['Build my career network', 'Explore new hobbies', 'Meet new people', 'Give back to community', 'Compete & win', 'Learn new skills']

const categoryMap: Record<string, string[]> = {
  Technology: ['Technology', 'Academic'],
  Business:   ['Business'],
  Media:      ['Media'],
  Arts:       ['Arts'],
  Sports:     ['Sports'],
  Community:  ['Community'],
  Academic:   ['Academic'],
  Volunteering: ['Community'],
}

export function Onboarding() {
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const { updateUser } = useAuth()

  const [step, setStep] = useState(0)
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [selectedActivity, setSelectedActivity] = useState('')
  const [selectedGoals, setSelectedGoals] = useState<string[]>([])
  const [showResults, setShowResults] = useState(false)

  const toggleInterest = (i: string) => {
    setSelectedInterests((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i])
  }

  const toggleGoal = (g: string) => {
    setSelectedGoals((prev) => prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g])
  }

  const getRecommendedClubs = () => {
    const cats = new Set(selectedInterests.flatMap((i) => categoryMap[i] || []))
    return getClubs().filter((c) => cats.has(c.category)).slice(0, 3)
  }

  const handleNext = () => {
    if (step < 2) setStep(step + 1)
    else setShowResults(true)
  }

  const handleFinish = () => {
    const prefs = { interests: selectedInterests, activityLevel: selectedActivity, goals: selectedGoals }
    localStorage.setItem('clubify_onboarding_prefs', JSON.stringify(prefs))
    localStorage.setItem('clubify_onboarded', 'true')
    updateUser({ joinedClubs: [] })
    navigate('/student/home')
  }

  const steps = [
    { title: 'What are your interests?', subtitle: 'Select all that apply', progress: 33 },
    { title: 'How active are you?', subtitle: 'Choose your typical engagement level', progress: 66 },
    { title: "What's your goal?", subtitle: 'Select all that apply', progress: 100 },
  ]

  const canNext = (
    (step === 0 && selectedInterests.length > 0) ||
    (step === 1 && selectedActivity !== '') ||
    (step === 2 && selectedGoals.length > 0)
  )

  const recommended = getRecommendedClubs()

  return (
    <div className="min-h-[var(--screen-h)] flex flex-col" style={{ background: 'var(--background)' }}>
      {!showResults ? (
        <>
          {/* Header */}
          <div className="pt-14 pb-6 px-6">
            <div className="flex items-center justify-between mb-4">
              <span className={cn('text-xs font-semibold font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                Step {step + 1} of 3
              </span>
              <button onClick={handleFinish} className={cn('text-xs font-semibold font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
                Skip
              </button>
            </div>
            {/* Step dots */}
            <div className="flex gap-2 mb-4">
              {[0, 1, 2].map((s) => (
                <div
                  key={s}
                  className={cn(
                    'h-1.5 rounded-full flex-1 transition-all duration-300',
                    s <= step ? 'bg-brand' : isDark ? 'bg-surface-2' : 'bg-border-strong'
                  )}
                />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="flex-1 px-6"
            >
              <h2 className={cn('text-2xl font-black mb-1 font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>
                {steps[step].title}
              </h2>
              <p className={cn('text-sm mb-6 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                {steps[step].subtitle}
              </p>

              {step === 0 && (
                <div className="flex flex-wrap gap-3">
                  {interests.map((i) => (
                    <motion.button
                      key={i}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => toggleInterest(i)}
                      className={cn(
                        'px-5 py-2.5 rounded-2xl text-sm font-semibold font-body border-2 transition-all',
                        selectedInterests.includes(i)
                          ? 'bg-brand border-brand text-white'
                          : isDark ? 'border-surface-2 text-ink-muted bg-surface' : 'border-border text-ink-muted bg-[#FFFFFF]'
                      )}
                    >
                      {i}
                    </motion.button>
                  ))}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-3">
                  {activityLevels.map((level) => (
                    <motion.button
                      key={level}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedActivity(level)}
                      className={cn(
                        'w-full px-4 py-4 rounded-2xl text-left text-sm font-semibold font-body border-2 transition-all',
                        selectedActivity === level
                          ? 'bg-brand border-brand text-white'
                          : isDark ? 'border-surface-2 text-ink-muted bg-surface' : 'border-border text-ink-muted bg-[#FFFFFF]'
                      )}
                    >
                      {level}
                    </motion.button>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-wrap gap-3">
                  {goals.map((g) => (
                    <motion.button
                      key={g}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => toggleGoal(g)}
                      className={cn(
                        'px-4 py-2.5 rounded-2xl text-sm font-semibold font-body border-2 transition-all',
                        selectedGoals.includes(g)
                          ? 'bg-brand border-brand text-white'
                          : isDark ? 'border-surface-2 text-ink-muted bg-surface' : 'border-border text-ink-muted bg-[#FFFFFF]'
                      )}
                    >
                      {g}
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="px-6 pb-10 pt-6">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleNext}
              disabled={!canNext}
              className="w-full py-4 rounded-2xl bg-brand text-white font-bold text-base font-body shadow-[0_4px_20px_rgba(75,43,238,0.30)] disabled:opacity-45 flex items-center justify-center gap-2 hover:bg-brand-strong transition-colors"
            >
              {step < 2 ? 'Next' : 'See My Clubs'}
              <ChevronRight size={18} />
            </motion.button>
          </div>
        </>
      ) : (
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="flex-1 flex flex-col px-6 pt-14">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-3xl bg-brand-tint flex items-center justify-center mx-auto mb-4">
              <Sparkles size={28} className="text-brand-text" />
            </div>
            <h2 className={cn('text-2xl font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>
              Your Top Picks!
            </h2>
            <p className={cn('text-sm mt-1 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
              Based on your interests, we think you'll love these clubs
            </p>
          </div>

          <div className="space-y-3 flex-1">
            {recommended.length > 0 ? recommended.map((club, i) => (
              <motion.div
                key={club.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.15 }}
                className={cn(
                  'flex items-center gap-4 p-4 rounded-2xl border-l-4 border-l-brand',
                  isDark ? 'bg-surface border border-surface-2' : 'bg-[#FFFFFF] border border-border shadow-sm'
                )}
              >
                <ClubLogo
                  src={club.logo}
                  alt=""
                  className="w-12 h-12 rounded-xl flex-shrink-0 border border-border"
                  fallback={
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl bg-gradient-to-br ${({ Technology: 'from-[#1A3A5C] to-[#2A5E70]', Sports: 'from-[#226B45] to-[#2E7D52]', Academic: 'from-[#4A3870] to-[#7B6EBC]', Community: 'from-[#2A5E70] to-[#3A7CB8]', Media: 'from-[#5C2A3A] to-[#D63B52]', Arts: 'from-[#7B6EBC] to-[#4A3870]' } as Record<string, string>)[club.category] ?? 'from-brand to-brand-strong'} select-none`}>
                      {({ Technology: '💻', Sports: '🏀', Academic: '📚', Community: '🤝', Media: '📸', Arts: '🎨' } as Record<string, string>)[club.category] ?? '🎓'}
                    </div>
                  }
                />
                <div className="flex-1">
                  <h4 className={cn('text-sm font-bold font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>{club.name}</h4>
                  <p className={cn('text-xs mt-0.5 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{club.memberCount}+ members · {club.category}</p>
                </div>
                {club.isRecruiting && (
                  <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-signal text-ink-fixed text-[10px] font-bold font-body">
                    <span className="w-1.5 h-1.5 rounded-full bg-ink-fixed pulse-dot" />
                    Recruiting
                  </span>
                )}
              </motion.div>
            )) : (
              <p className={cn('text-center text-sm font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
                Explore all clubs to find your match!
              </p>
            )}
          </div>

          <div className="pb-10 pt-6">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleFinish}
              className="w-full py-4 rounded-2xl bg-brand text-white font-bold text-base font-body shadow-[0_4px_20px_rgba(75,43,238,0.30)] hover:bg-brand-strong transition-colors"
            >
              Get Started 🎉
            </motion.button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
