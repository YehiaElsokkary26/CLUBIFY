import { GraduationCap, Compass } from 'lucide-react'
import { TopBar } from '../../components/layout/TopBar'
import { usheringEvents, type UsheringEvent } from '../../data/ushering'

const ICONS = { graduation: GraduationCap, orientation: Compass }

const DETAILS: { key: Exclude<keyof UsheringEvent, 'id' | 'title'>; label: string }[] = [
  { key: 'date', label: 'Date' },
  { key: 'location', label: 'Location' },
  { key: 'whoCanJoin', label: 'Who can join' },
  { key: 'howToSignUp', label: 'How to sign up' },
  { key: 'deadline', label: 'Sign-up deadline' },
  { key: 'organiser', label: 'Organiser' },
]

export function Ushering() {
  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-28 bg-background">
      <TopBar title="Ushering" showBack />
      <div className="px-4 space-y-3">
        <p className="px-1 text-sm font-body text-ink-muted">The two main ushering events at GUC.</p>
        {usheringEvents.map((event) => {
          const Icon = ICONS[event.id]
          return (
            <section key={event.id} className="rounded-2xl bg-surface border border-border p-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-brand-tint text-brand-text flex items-center justify-center flex-shrink-0">
                  <Icon size={20} />
                </span>
                <h2 className="text-base font-black font-display text-ink">{event.title}</h2>
              </div>
              <dl className="mt-3 divide-y divide-border">
                {DETAILS.map(({ key, label }) => (
                  <div key={key} className="flex justify-between gap-4 py-2">
                    <dt className="text-xs font-body text-ink-muted flex-shrink-0">{label}</dt>
                    <dd className={`text-xs font-body text-right min-w-0 break-words ${event[key] ? 'font-bold text-ink' : 'text-ink-subtle'}`}>
                      {event[key] ?? 'To be announced'}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )
        })}
      </div>
    </div>
  )
}
