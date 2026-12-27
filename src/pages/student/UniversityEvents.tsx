/**
 * Where an event editor adds, changes and removes university events. Saving
 * waits for the server, so a refusal is shown in the form and nothing typed
 * is lost.
 */
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarPlus, Pencil, Trash2 } from 'lucide-react'
import { canEditCampusEvents, deleteCampusEvent, getCampusEvents, saveCampusEvent } from '../../lib/db'
import { useToast } from '../../components/shared/Toast'
import { daysUntil } from '../../lib/discover'
import { GENRES, SPORTS } from '../../lib/eventList'
import { cn } from '../../lib/utils'
import type { EventGenre, Sport, Team, UniversityEvent, UniversityEventType } from '../../data/types'

const TYPES: UniversityEventType[] = ['Bazaar', 'Fair', 'Talk', 'Workshop', 'Career', 'Concert', 'Social', 'Competition', 'Tryout']

type Draft = Omit<UniversityEvent, 'id' | 'type' | 'genre' | 'sport' | 'team' | 'signupDeadline' | 'link'> & {
  type: UniversityEventType | ''
  genre: EventGenre | ''
  sport: Sport | ''
  team: Team | ''
  signupDeadline: string
  link: string
}

const EMPTY: Draft = { title: '', type: '', genre: '', sport: '', team: '', date: '', time: '', location: '', description: '', signupDeadline: '', link: '' }

/** The first thing wrong with the form, in words; the server checks again. */
function problemWith(d: Draft): string | null {
  if (!d.title.trim()) return 'Give the event a title.'
  if (!d.type) return 'Choose a type.'
  if (!d.genre) return 'Choose a genre.'
  if (d.type === 'Tryout' && !d.sport) return 'Choose the sport.'
  if (!d.date) return 'Choose a date.'
  if (d.signupDeadline && d.signupDeadline > d.date) return 'Registration must close on or before the day of the event.'
  if (d.link && !/^https?:\/\//i.test(d.link.trim())) return 'The registration link must start with http:// or https://'
  return null
}

const inputClass = 'w-full min-w-0 px-3 py-2.5 rounded-xl text-sm font-body outline-none border border-border bg-surface-2 text-ink focus:border-brand'

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[10px] font-bold uppercase tracking-widest font-body text-ink-muted mb-1">{label}</label>
      {children}
    </div>
  )
}

function Choice({ label, options, value, onPick }: { label: string; options: string[][]; value: string; onPick: (value: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-[10px] font-bold uppercase tracking-widest font-body text-ink-muted mb-1">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, name]) => (
          <button key={name} type="button" aria-pressed={value === option} onClick={() => onPick(option)} className={cn('px-3 py-1.5 rounded-full text-xs font-bold font-body', value === option ? 'bg-accent text-ink-fixed' : 'bg-surface-2 text-ink-muted')}>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

export function UniversityEvents() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [events, setEvents] = useState(getCampusEvents)
  // null: the list. 'new' or an event's id: the form
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  if (!canEditCampusEvents()) return <Navigate to="/student/home" replace />

  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }))

  const open = (event?: UniversityEvent) => {
    setDraft(event ? { ...EMPTY, ...event } : EMPTY)
    setEditing(event?.id ?? 'new')
    setProblem(null)
    setDeleting(null)
  }

  const save = async () => {
    const wrong = problemWith(draft)
    if (wrong || !draft.type || !draft.genre) return setProblem(wrong)
    setBusy(true)
    setProblem(null)
    try {
      await saveCampusEvent(
        {
          title: draft.title.trim(), type: draft.type, genre: draft.genre, date: draft.date,
          // Blank clears them; other types have neither
          sport: (draft.type === 'Tryout' ? draft.sport : '') as Sport, team: (draft.type === 'Tryout' ? draft.team : '') as Team, time: draft.time.trim(),
          location: draft.location.trim(), description: draft.description.trim(),
          signupDeadline: draft.signupDeadline, link: draft.link.trim(),
        },
        editing === 'new' ? undefined : editing!
      )
      setEvents(getCampusEvents())
      setEditing(null)
      toast('Event saved', 'success')
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'Could not save the event.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    setBusy(true)
    try {
      await deleteCampusEvent(id)
      setEvents(getCampusEvents())
      toast('Event deleted', 'info')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete the event.', 'error')
    } finally {
      setBusy(false)
      setDeleting(null)
    }
  }

  const upcoming = events.filter((e) => daysUntil(e.date) >= 0)
  const past = events.filter((e) => daysUntil(e.date) < 0).reverse()

  const card = (e: UniversityEvent, over: boolean) => {
    const day = new Date(`${e.date}T12:00:00`)
    return (
      <li key={e.id} className="rounded-2xl p-3 bg-surface border border-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className={cn('w-12 flex-shrink-0 rounded-xl py-1.5 text-center', over ? 'bg-surface-2 text-ink-muted' : 'bg-brand text-on-brand')}>
            <p className="text-lg font-black font-display leading-none">{day.getDate()}</p>
            <p className="text-[9px] font-bold uppercase tracking-wider font-body">{day.toLocaleDateString('en-GB', { month: 'short' })}</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold font-body text-ink break-words">{e.title}</p>
            <p className="text-[11px] font-body text-ink-muted truncate">{[e.type, e.location, e.time].filter(Boolean).join(' · ')}</p>
          </div>
          <button type="button" aria-label={`Edit ${e.title}`} onClick={() => open(e)} className="w-8 h-8 rounded-full flex items-center justify-center bg-brand-tint text-ink flex-shrink-0">
            <Pencil size={14} />
          </button>
          <button type="button" aria-label={`Delete ${e.title}`} onClick={() => setDeleting(e.id)} className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-2 text-danger flex-shrink-0">
            <Trash2 size={14} />
          </button>
        </div>
        {deleting === e.id && (
          <div className="mt-3 flex items-center gap-2">
            <p className="flex-1 text-xs font-body text-ink-muted">Delete this event?</p>
            <button type="button" disabled={busy} onClick={() => void remove(e.id)} className="px-3 py-1.5 rounded-full text-xs font-bold font-body bg-danger text-surface">Yes, delete</button>
            <button type="button" onClick={() => setDeleting(null)} className="px-3 py-1.5 rounded-full text-xs font-bold font-body bg-surface-2 text-ink">Keep</button>
          </div>
        )}
      </li>
    )
  }

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-28 bg-background">
      <header className="sticky top-0 z-20 px-5 pt-12 pb-4 bg-band rounded-b-[28px] dark:rounded-none">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Back"
            onClick={() => (editing ? setEditing(null) : navigate(-1))}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-surface text-ink shadow-sm flex-shrink-0"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-black font-display leading-tight text-on-band">
              {editing === 'new' ? 'New event' : editing ? 'Change event' : 'University events'}
            </h1>
            <p className="text-[11px] font-body text-on-band">Every signed-in student can see these.</p>
          </div>
        </div>
      </header>

      {editing ? (
        <div className="px-4 pt-4">
          <div className="rounded-2xl p-4 space-y-3 bg-surface shadow-sm">
            <Field id="ue-title" label="Title">
              <input id="ue-title" className={inputClass} value={draft.title} onChange={set('title')} maxLength={200} />
            </Field>
            <div role="group" aria-label="Type">
              <p className="text-[10px] font-bold uppercase tracking-widest font-body text-ink-muted mb-1">Type</p>
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={draft.type === t}
                    onClick={() => setDraft((d) => ({ ...d, type: t }))}
                    className={cn('px-3 py-1.5 rounded-full text-xs font-bold font-body', draft.type === t ? 'bg-accent text-ink-fixed' : 'bg-surface-2 text-ink-muted')}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div role="group" aria-label="Genre">
              <p className="text-[10px] font-bold uppercase tracking-widest font-body text-ink-muted mb-1">Genre</p>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={draft.genre === g}
                    onClick={() => setDraft((d) => ({ ...d, genre: g }))}
                    className={cn('px-3 py-1.5 rounded-full text-xs font-bold font-body', draft.genre === g ? 'bg-accent text-ink-fixed' : 'bg-surface-2 text-ink-muted')}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            {draft.type === 'Tryout' && (
              <>
                <Choice label="Sport" options={SPORTS.map((s) => [s, s])} value={draft.sport} onPick={(sport) => setDraft((d) => ({ ...d, sport: sport as Sport }))} />
                <Choice label="Team" options={[['', 'Not said'], ['Men', 'Men'], ['Women', 'Women']]} value={draft.team} onPick={(team) => setDraft((d) => ({ ...d, team: team as Team | '' }))} />
              </>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field id="ue-date" label="Date">
                <input id="ue-date" type="date" className={inputClass} value={draft.date} onChange={set('date')} />
              </Field>
              <Field id="ue-time" label="Time">
                <input id="ue-time" className={inputClass} value={draft.time} onChange={set('time')} placeholder="4:00 PM" maxLength={40} />
              </Field>
            </div>
            <Field id="ue-place" label="Place">
              <input id="ue-place" className={inputClass} value={draft.location} onChange={set('location')} maxLength={200} />
            </Field>
            <p className="text-[11px] font-body text-ink-muted">Fill the next two only if people must register to come.</p>
            <Field id="ue-signup" label="Register by">
              <input id="ue-signup" type="date" className={inputClass} value={draft.signupDeadline} onChange={set('signupDeadline')} />
            </Field>
            <Field id="ue-link" label="Registration link">
              <input id="ue-link" type="url" className={inputClass} value={draft.link} onChange={set('link')} placeholder="https://" maxLength={2000} />
            </Field>
            <Field id="ue-details" label="Details">
              <textarea id="ue-details" rows={3} className={cn(inputClass, 'resize-none')} value={draft.description} onChange={set('description')} maxLength={5000} />
            </Field>

            {problem && <p role="alert" className="text-xs font-bold font-body text-danger">{problem}</p>}
            <button type="button" disabled={busy} onClick={() => void save()} className="w-full py-3 rounded-2xl text-sm font-bold font-body bg-brand text-on-brand disabled:opacity-60">
              {busy ? 'Saving…' : 'Save event'}
            </button>
            <button type="button" disabled={busy} onClick={() => setEditing(null)} className="w-full py-2 text-xs font-bold font-body text-ink-muted">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="px-4 pt-4 space-y-4">
          <button type="button" onClick={() => open()} className="w-full py-3 rounded-2xl text-sm font-bold font-body bg-brand text-on-brand flex items-center justify-center gap-2">
            <CalendarPlus size={17} /> Add event
          </button>
          {events.length === 0 && (
            <p className="text-center text-sm font-body text-ink-muted py-8">No university events yet.</p>
          )}
          {upcoming.length > 0 && <ul className="space-y-3">{upcoming.map((e) => card(e, false))}</ul>}
          {past.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest font-body text-ink-muted mb-2">Past</p>
              <ul className="space-y-3">{past.map((e) => card(e, true))}</ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
