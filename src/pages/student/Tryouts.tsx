/** Team tryouts by sport, with a switch to be told when new ones are added. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/shared/Toast'
import { BACKEND_ENABLED } from '../../lib/backend'
import { getCampusEvents, getFollowedSports, setSportFollow } from '../../lib/db'
import { comingUp, fullDate, SPORTS } from '../../lib/eventList'
import { cn } from '../../lib/utils'
import type { Sport } from '../../data/types'

const sportName = (sport: Sport) => (sport === 'Other' ? 'Other sports' : sport)

export function Tryouts() {
  const navigate = useNavigate()
  const { isGuest } = useAuth()
  const { toast } = useToast()
  const [followed, setFollowed] = useState(getFollowedSports)
  const [busy, setBusy] = useState<Sport | null>(null)
  // Following needs an account on the server
  const canFollow = BACKEND_ENABLED && !isGuest
  const tryouts = comingUp(getCampusEvents().filter((e) => e.type === 'Tryout'))

  const toggle = async (sport: Sport) => {
    setBusy(sport)
    try {
      await setSportFollow(sport, !followed.includes(sport))
      setFollowed(getFollowedSports())
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save that.', 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-28 bg-background">
      <header className="sticky top-0 z-20 px-5 pt-12 pb-4 bg-band rounded-b-[28px] dark:rounded-none">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Back" onClick={() => navigate('/student/events')} className="w-9 h-9 rounded-full flex items-center justify-center bg-surface text-ink shadow-sm flex-shrink-0">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-2xl font-black font-display leading-tight text-on-band">Tryouts</h1>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-3">
        {!canFollow && <p className="text-center text-xs font-body text-ink-muted">Sign in to see tryouts and be told about new ones.</p>}
        {SPORTS.map((sport) => {
          const on = followed.includes(sport)
          const coming = tryouts.filter((e) => (e.sport ?? 'Other') === sport)
          return (
            <section key={sport} aria-label={sportName(sport)} className="rounded-2xl p-4 bg-surface border border-border shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-black font-display text-ink">{sportName(sport)}</h2>
                {canFollow && (
                  <button type="button" role="switch" aria-checked={on} aria-label={`Tell me about ${sportName(sport)} tryouts`} disabled={busy === sport} onClick={() => void toggle(sport)} className={cn('relative w-11 h-6 rounded-full flex-shrink-0 disabled:opacity-60', on ? 'bg-brand' : 'bg-border-strong')}>
                    <span className={cn('absolute top-[3px] w-[18px] h-[18px] rounded-full bg-white transition-all', on ? 'left-[23px]' : 'left-[3px]')} />
                  </button>
                )}
              </div>
              {canFollow && <p className="mt-1 text-xs font-body text-ink-muted">{on ? 'You will be told when tryouts are announced' : 'Switch on to be told'}</p>}
              {coming.length === 0 && <p className="mt-2 text-[11px] font-body text-ink-subtle">Nothing announced yet</p>}
              {coming.map((e) => (
                <button key={e.id} type="button" onClick={() => navigate(`/student/events/${e.id}`)} className="mt-3 pt-3 border-t border-border w-full flex items-center gap-2 text-left">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold font-body text-ink break-words">{e.title}</span>
                    <span className="block text-xs font-body text-ink-muted">{[fullDate(e.date, 'short'), e.time, e.location, e.team].filter(Boolean).join(' · ')}</span>
                  </span>
                  <ChevronRight size={16} className="text-ink-muted flex-shrink-0" />
                </button>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
