import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Moon, Sun, Bell, Globe, Info, LogOut, ChevronRight, X, FileText } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../components/shared/Toast'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { cn } from '../../lib/utils'

export function Settings() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { isDark, toggleDark } = useTheme()
  const { toast } = useToast()
  const [notifs, setNotifs] = useLocalStorage('clubify_notifs_enabled', true)
  const [showLanguage, setShowLanguage] = useState(false)
  const [language, setLanguage] = useLocalStorage<'English' | 'Arabic'>('clubify_language', 'English')

  const handleLogout = () => {
    logout()
    navigate('/login')
    toast('Signed out successfully', 'info')
  }

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div>
      <p className={cn('text-xs font-bold uppercase tracking-wider px-5 mb-2 font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
        {title}
      </p>
      <div className={cn('mx-5 rounded-2xl overflow-hidden', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
        {children}
      </div>
    </div>
  )

  const Row = ({ icon, label, right, onClick, danger }: {
    icon: React.ReactNode
    label: string
    right?: React.ReactNode
    onClick?: () => void
    danger?: boolean
  }) => (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-4 border-b last:border-0 transition-all text-left',
        isDark ? 'border-surface-2' : 'border-border',
        onClick && !danger && (isDark ? 'active:bg-surface-2' : 'active:bg-[#FFFFFF]')
      )}
    >
      <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', danger ? 'bg-red-100' : isDark ? 'bg-surface-2' : 'bg-surface-2')}>
        <div className={danger ? 'text-red-500' : isDark ? 'text-ink-muted' : 'text-ink-muted'}>{icon}</div>
      </div>
      <span className={cn('flex-1 text-sm font-semibold font-body', danger ? 'text-red-500' : isDark ? 'text-white' : 'text-ink')}>
        {label}
      </span>
      {right}
    </button>
  )

  const Toggle = ({ value, onChange }: { value: boolean; onChange: () => void }) => (
    <button
      onClick={(e) => { e.stopPropagation(); onChange() }}
      className={cn('w-12 h-6 rounded-full transition-all duration-300 relative', value ? 'bg-brand' : isDark ? 'bg-surface-2' : 'bg-border')}
    >
      <motion.div
        animate={{ x: value ? 24 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-1 w-4 h-4 rounded-full bg-[#FFFFFF] shadow-sm"
      />
    </button>
  )

  return (
    <div className="phone-scroll h-[844px] pb-10" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div className={cn('pt-12 pb-4 px-5', isDark ? 'bg-background' : 'bg-background')}>
        <h1 className={cn('text-2xl font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>Settings</h1>
      </div>

      <div className="space-y-6">
        <Section title="Appearance">
          <Row
            icon={isDark ? <Moon size={16} /> : <Sun size={16} />}
            label="Dark Mode"
            onClick={toggleDark}
            right={<Toggle value={isDark} onChange={toggleDark} />}
          />
        </Section>

        <Section title="Preferences">
          <Row
            icon={<Bell size={16} />}
            label="Notifications"
            onClick={() => { setNotifs((v) => !v); toast(!notifs ? 'Notifications on' : 'Notifications off', 'info') }}
            right={<Toggle value={notifs} onChange={() => { setNotifs((v) => !v); toast(!notifs ? 'Notifications on' : 'Notifications off', 'info') }} />}
          />
          <Row
            icon={<Globe size={16} />}
            label="Language"
            onClick={() => setShowLanguage(true)}
            right={
              <div className="flex items-center gap-2">
                <span className={cn('text-sm font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{language}</span>
                <ChevronRight size={16} className={isDark ? 'text-ink-muted' : 'text-ink-subtle'} />
              </div>
            }
          />
        </Section>

        <Section title="About">
          <Row
            icon={<FileText size={16} />}
            label="Terms & Conditions"
            onClick={() => navigate('/terms')}
            right={<ChevronRight size={16} className={isDark ? 'text-ink-muted' : 'text-ink-subtle'} />}
          />
          <Row
            icon={<Info size={16} />}
            label="About Clubify"
            right={<ChevronRight size={16} className={isDark ? 'text-ink-muted' : 'text-ink-subtle'} />}
          />
          <div className="px-4 py-3">
            <p className={cn('text-xs font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
              Version 1.0.0 · Built for GUC students
            </p>
            <p className={cn('text-xs mt-0.5 font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>
              © 2026 Clubify. All rights reserved.
            </p>
          </div>
        </Section>

        <Section title="Account">
          <Row
            icon={<LogOut size={16} />}
            label="Sign Out"
            onClick={handleLogout}
            danger
          />
        </Section>
      </div>

      {/* Language bottom sheet */}
      <AnimatePresence>
        {showLanguage && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black z-40"
              onClick={() => setShowLanguage(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className={cn('fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] rounded-t-3xl z-50 px-5 pb-10 pt-5', isDark ? 'bg-surface' : 'bg-[#FFFFFF]')}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className={cn('text-lg font-bold font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>Select Language</h3>
                <button onClick={() => setShowLanguage(false)} className={cn('w-8 h-8 rounded-full flex items-center justify-center', isDark ? 'bg-surface-2' : 'bg-surface-2')}>
                  <X size={16} className={isDark ? 'text-ink-muted' : 'text-ink-muted'} />
                </button>
              </div>
              {(['English', 'Arabic'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => { setLanguage(lang); setShowLanguage(false); toast(`Language set to ${lang}`, 'success') }}
                  className={cn(
                    'w-full flex items-center justify-between px-4 py-4 rounded-2xl mb-2 border-2 transition-all',
                    language === lang ? 'border-brand bg-brand/5' : isDark ? 'border-surface-2 bg-surface-2' : 'border-border'
                  )}
                >
                  <span className={cn('text-sm font-semibold font-body', isDark ? 'text-white' : 'text-ink')}>{lang}</span>
                  {language === lang && <div className="w-4 h-4 rounded-full bg-brand" />}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
