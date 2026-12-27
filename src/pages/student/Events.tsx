/**
 * The Events tab: what is coming up and what has passed, filtered by genre.
 * The view and filter live in the address, so Back returns to them.
 */
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, GraduationCap, Lock, Trophy } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { BACKEND_ENABLED } from '../../lib/backend'
import { allEvents, comingUp, fullDate, genreGradient, isOver, missed, GENRES, type ListedEvent } from '../../lib/eventList'
import { clubGradient } from '../../lib/clubColors'
import { cn } from '../../lib/utils'
import type { EventGenre } from '../../data/types'

// "Other" has no filter of its own: those events show under All
const FILTERS = ['All', ...GENRES.filter((g) => g !== 'Other')] as ('All' | EventGenre)[]

function EventCard({ event, onOpen }: { event: ListedEvent; onOpen: () => void }) {
  const day = new Date(`${event.date.slice(0, 10)}T12:00:00`)
  const colour = event.club ? clubGradient(event.club) : genreGradient(event.genre)
  const facts = [['Date', fullDate(event.date, 'short')], ['Time', event.time], ['Place', event.location]].filter(([, v]) => v)
  const over = isOver(event.date)
  return (
    <button type="button" data-testid="event-card" onClick={onOpen} className={cn('w-full text-left rounded-2xl p-3.5 bg-surface border border-border shadow-sm', over && 'event-over')}>
      <span className="flex gap-3">
        <span className="w-13 flex-shrink-0 self-start rounded-xl py-2 text-center text-white" style={{ background: colour }}>
          <span className="block text-xl font-black font-display leading-none">{day.getDate()}</span>
          <span className="block text-[9px] font-bold uppercase tracking-wider font-body">{day.toLocaleDateString('en-GB', { month: 'short' })}</span>
        </span>
        <span className="block min-w-0 flex-1">
          <h2 className="text-[15px] font-bold font-display leading-tight text-ink break-words">{event.title}</h2>
          <dl className="mt-1.5 grid grid-cols-[2.6rem_1fr] gap-y-0.5 text-xs font-body">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="font-semibold text-ink-subtle">{label}</dt>
                <dd className="text-ink break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </span>
      </span>
      {event.description && <span className="mt-2 block text-[11px] font-body leading-relaxed text-ink-muted line-clamp-3">{event.description}</span>}
      {(event.genre || event.club) && (
        <span className="mt-2 inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold font-body text-white" style={{ background: colour }}>
          {event.genre ?? event.club!.name}
        </span>
      )}
      {over && (
        <span className="mt-2 ml-2 inline-flex items-center gap-1 text-[10px] font-bold font-body uppercase tracking-wide text-ink">
          <Lock size={11} /> Ended
        </span>
      )}
    </button>
  )
}

export function Events() {
  const navigate = useNavigate()
  const { isGuest } = useAuth()
  const [params, setParams] = useSearchParams()
  const past = params.get('view') === 'missed'
  const genre = FILTERS.find((f) => f === params.get('genre')) ?? 'All'

  const show = (view: boolean, g: string) =>
    setParams({ ...(view && { view: 'missed' }), ...(g !== 'All' && { genre: g }) }, { replace: true })

  const events = (past ? missed : comingUp)(allEvents()).filter((e) => genre === 'All' || e.genre === genre)

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-28 bg-background">
      <header className="sticky top-0 z-20 px-5 pt-12 pb-3 bg-band rounded-b-[28px] dark:rounded-none">
        <h1 className="text-2xl font-black font-display leading-tight text-on-band">Events</h1>
        <div role="tablist" aria-label="Which events" className="mt-3 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-surface-2">
          {[['Coming up', false], ['Did I miss it?', true]].map(([label, isPast]) => (
            <button
              key={String(label)}
              type="button"
              role="tab"
              aria-selected={past === isPast}
              onClick={() => show(isPast as boolean, genre)}
              className={cn('py-2 rounded-xl text-xs font-bold font-body', past === isPast ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted')}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Genre" className="flex gap-2 mt-3 -mx-5 px-5 overflow-x-auto events-hscroll pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={genre === f}
              onClick={() => show(past, f)}
              className={cn('px-3.5 py-1.5 rounded-full text-xs font-bold font-body whitespace-nowrap flex-shrink-0', genre === f ? 'bg-chip-on text-chip-on-text' : 'bg-surface text-ink-muted')}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      <div className="px-4 pt-4 space-y-3">
        {!past && (genre === 'All' || genre === 'Sports') && (
          <button type="button" onClick={() => navigate('/student/tryouts')} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface border border-border text-left">
            <span className="w-10 h-10 rounded-xl bg-brand-tint text-brand-text flex items-center justify-center flex-shrink-0">
              <Trophy size={20} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-black font-display uppercase tracking-wide text-ink">Tryouts</span>
              <span className="block text-xs font-body text-ink-muted truncate">Football, basketball and more</span>
            </span>
            <ChevronRight size={16} className="text-ink-muted flex-shrink-0" />
          </button>
        )}

        {!past && genre === 'All' && (
          <button type="button" onClick={() => navigate('/student/ushering')} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface border border-border text-left">
            <span className="w-10 h-10 rounded-xl bg-brand-tint text-brand-text flex items-center justify-center flex-shrink-0">
              <GraduationCap size={20} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-black font-display uppercase tracking-wide text-ink">Ushering</span>
              <span className="block text-xs font-body text-ink-muted truncate">Graduation and Orientation</span>
            </span>
            <ChevronRight size={16} className="text-ink-muted flex-shrink-0" />
          </button>
        )}

        {BACKEND_ENABLED && isGuest && (
          <p className="text-center text-xs font-body text-ink-muted">Sign in to see university events.</p>
        )}

        {events.map((e) => (
          <EventCard key={e.id} event={e} onOpen={() => navigate(`/student/events/${e.id}`)} />
        ))}

        {events.length === 0 && (
          <p className="text-center text-sm font-body text-ink-muted py-10">
            {past ? 'Nothing here yet.' : 'No events coming up.'}
          </p>
        )}
      </div>
    </div>
  )
}
