/** One event, with everything that is known about it and nothing more. */
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarPlus, ChevronRight, Lock, Smartphone } from 'lucide-react'
import { ClubLogo } from '../../components/shared/ClubLogo'
import { allEvents, fullDate, genreGradient, isGone, isOver } from '../../lib/eventList'
import { clubGradient } from '../../lib/clubColors'
import { cn } from '../../lib/utils'
import { calendarFile, googleCalendarUrl, type CalendarEvent } from '../../lib/calendar'

// Hands the phone a calendar file, which its calendar app opens
function saveToPhone(event: CalendarEvent) {
  const url = URL.createObjectURL(new Blob([calendarFile(event)], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${event.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'event'}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function EventDetail() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  // 'default' means the app opened here, so there is nothing to go back to
  const { key } = useLocation()
  const event = allEvents().find((e) => e.id === eventId)
  if (!event || isGone(event.date)) return <Navigate to="/student/events" replace />
  const over = isOver(event.date)

  const colour = event.club ? clubGradient(event.club) : genreGradient(event.genre)
  const facts = [['Date', fullDate(event.date)], ['Time', event.time], ['Place', event.location], ['Team', event.team ?? '']].filter(([, v]) => v)
  // A link means the event needs registration; a finished one takes none
  const link = !over && event.link && /^https?:\/\//i.test(event.link) ? event.link : undefined
  const deadline = over ? undefined : event.signupDeadline

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-28 bg-background">
      <div className={cn('px-5 pt-12 pb-5 text-white rounded-b-[28px]', over && 'event-over')} style={{ background: colour }}>
        <button
          type="button"
          aria-label="Back"
          onClick={() => (key === 'default' ? navigate('/student/events') : navigate(-1))}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-black/30"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="mt-8 text-2xl font-black font-display leading-tight text-balance break-words">{event.title}</h1>
        {(event.genre || event.club) && (
          <span className="mt-2 inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold font-body bg-white/25">
            {event.genre ?? event.club!.name}
          </span>
        )}
      </div>

      {over && (
        <p className="mx-4 mt-4 flex items-center justify-center gap-2 text-sm font-bold font-body text-ink">
          <Lock size={15} /> This event is over
        </p>
      )}

      <div className={cn('px-4 pt-4 space-y-3', over && 'event-over')}>
        <dl className="rounded-2xl px-4 bg-surface border border-border divide-y divide-border">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3 text-sm font-body">
              <dt className="text-ink-subtle">{label}</dt>
              <dd className="font-bold text-ink text-right break-words min-w-0">{value}</dd>
            </div>
          ))}
        </dl>

        {event.description && (
          <div className="rounded-2xl p-4 bg-surface border border-border">
            <h2 className="text-sm font-bold font-body text-ink">About</h2>
            <p className="mt-1 text-sm font-body leading-relaxed text-ink-muted whitespace-pre-line break-words">{event.description}</p>
          </div>
        )}

        {(deadline || link) && (
          <div className="rounded-2xl p-4 bg-surface border border-border space-y-3">
            {deadline && <p className="text-sm font-bold font-body text-ink">Register by {fullDate(deadline)}</p>}
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="block text-center py-3 rounded-2xl text-sm font-bold font-body bg-brand text-on-brand">
                Register to attend
              </a>
            )}
          </div>
        )}

        {!over && (
          <div className="rounded-2xl p-4 bg-surface border border-border space-y-2">
            <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold font-body bg-brand-tint text-ink">
              <CalendarPlus size={17} /> Add to Google Calendar
            </a>
            <button type="button" onClick={() => saveToPhone(event)} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold font-body bg-surface-2 text-ink">
              <Smartphone size={17} /> Add to my phone's calendar
            </button>
          </div>
        )}

        {event.club && (
          <button type="button" onClick={() => navigate(`/student/clubs/${event.club!.slug}`)} className="w-full flex items-center gap-3 rounded-2xl p-4 bg-surface border border-border text-left">
            <ClubLogo src={event.club.logo} alt="" className="w-10 h-10 rounded-xl border border-border flex-shrink-0" fallback={null} />
            <span className="flex-1 min-w-0 text-sm font-bold font-body text-ink truncate">By {event.club.name}</span>
            <ChevronRight size={16} className="text-ink-muted flex-shrink-0" />
          </button>
        )}
      </div>
    </div>
  )
}
