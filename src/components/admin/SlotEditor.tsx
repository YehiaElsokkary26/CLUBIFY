import { useState } from 'react'
import { format } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../shared/Toast'
import { addSlot, getApplications, getSlots, removeSlot } from '../../lib/db'
import { cn } from '../../lib/utils'
import type { Club } from '../../data/types'

/** Where a club admin opens the interview times applicants can pick from. */
export function SlotEditor({ club }: { club: Club }) {
  const { isDark } = useTheme()
  const { toast } = useToast()
  const [slots, setSlots] = useState(() => getSlots(club.id))
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [openedAt] = useState(() => Date.now())

  const applications = getApplications(club.id)
  const sorted = [...slots].sort((a, b) => Date.parse(a.datetime) - Date.parse(b.datetime))

  const add = () => {
    if (!date || !time) { toast('Pick a date and a time', 'error'); return }
    const when = new Date(`${date}T${time}`)
    if (when.getTime() <= Date.now()) { toast('That time has already passed', 'error'); return }
    if (slots.some((s) => Date.parse(s.datetime) === when.getTime())) { toast('That time is already listed', 'error'); return }
    addSlot({ clubId: club.id, committeeId: '', datetime: when.toISOString() })
    setSlots(getSlots(club.id))
    setTime('')
    toast('Interview time added', 'success')
  }

  const remove = (id: string) => {
    removeSlot(id)
    setSlots(getSlots(club.id))
    toast('Interview time removed', 'info')
  }

  const muted = isDark ? 'text-ink-subtle' : 'text-ink-muted'
  const input = cn('w-full min-w-0 px-3 py-2.5 rounded-xl text-sm font-body outline-none border', isDark ? 'bg-surface-2 border-border-strong text-white' : 'bg-[#FFFFFF] border-border text-ink')

  return (
    <div className="space-y-3">
      {!club.isRecruiting && (
        <p className={cn('text-xs font-body', muted)}>
          Students can't apply yet. Turn on "Recruiting now" in the Club tab.
        </p>
      )}

      {sorted.length === 0 && (
        <p className={cn('text-xs font-body', muted)}>
          No interview times yet. Until you add one, students apply without picking a time.
        </p>
      )}

      {sorted.map((slot) => {
        const when = new Date(slot.datetime)
        const past = when.getTime() <= openedAt
        const applicant = applications.find((a) => a.slotId === slot.id)?.studentName
        return (
          <div key={slot.id} className={cn('flex items-center gap-3 p-3 rounded-xl', isDark ? 'bg-surface-2' : 'bg-[#FFFFFF]', past && 'opacity-60')}>
            <div className="flex-1 min-w-0">
              <p className={cn('text-xs font-bold font-body', isDark ? 'text-white' : 'text-ink')}>{format(when, 'EEE d MMM yyyy, h:mm a')}</p>
              <p className={cn('text-[10px] font-body truncate', muted)}>
                {slot.isBooked ? `Booked${applicant ? ` by ${applicant}` : ''}` : past ? 'Past, not booked' : 'Open'}
              </p>
            </div>
            {!slot.isBooked && (
              <button
                onClick={() => remove(slot.id)}
                aria-label={`Remove ${format(when, 'd MMM, h:mm a')}`}
                className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )
      })}

      <div className="grid grid-cols-2 gap-2">
        <label className={cn('text-xs font-semibold font-body min-w-0', muted)}>
          Date
          <input type="date" value={date} min={format(openedAt, 'yyyy-MM-dd')} onChange={(e) => setDate(e.target.value)}
            className={cn(input, 'mt-1')} style={{ colorScheme: isDark ? 'dark' : 'light' }} />
        </label>
        <label className={cn('text-xs font-semibold font-body min-w-0', muted)}>
          Time
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
            className={cn(input, 'mt-1')} style={{ colorScheme: isDark ? 'dark' : 'light' }} />
        </label>
      </div>
      <button onClick={add} className="w-full py-3 rounded-xl bg-brand text-white text-sm font-bold font-body flex items-center justify-center gap-2">
        <Plus size={14} /> Add interview time
      </button>
    </div>
  )
}
