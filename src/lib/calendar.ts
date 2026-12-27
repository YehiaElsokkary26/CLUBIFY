/**
 * Putting an event into the student's own calendar. Only what the event says
 * is used: no end time is made up, and a time that can't be read for certain
 * becomes an all-day entry with the words kept in the description.
 */
export interface CalendarEvent {
  id: string
  title: string
  date: string
  time: string
  location: string
  description: string
}

/** "4:00 PM" or "16:00" as 160000; null when it could mean more than one time. */
function clock(text: string): string | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?(m)?\.?$/i.exec(text.trim())
  if (!m) return null
  let hour = Number(m[1])
  const minute = Number(m[2] ?? 0)
  const half = m[3]?.toLowerCase()
  if (minute > 59) return null
  if (half) {
    if (!m[4] || hour < 1 || hour > 12) return null
    hour = (hour % 12) + (half === 'p' ? 12 : 0)
  } else if (!m[2] || hour < 13 || hour > 23) {
    return null
  }
  return `${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`
}

export function parseTimes(text: string): { start: string; end?: string } | null {
  const parts = text.split(/\s*(?:-|–|—|\bto\b)\s*/i)
  if (parts.length > 2) return null
  const [start, end] = parts.map(clock)
  if (!start) return null
  if (parts.length === 1) return { start }
  return end && end > start ? { start, end } : null
}

const compact = (date: string) => date.slice(0, 10).replace(/-/g, '')

function nextDay(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return compact(d.toISOString())
}

function details(e: CalendarEvent): string {
  const vague = e.time && !parseTimes(e.time) ? `Time: ${e.time}` : ''
  return [vague, e.description].filter(Boolean).join('\n')
}

export function googleCalendarUrl(e: CalendarEvent): string {
  const times = parseTimes(e.time)
  const day = compact(e.date)
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: times ? `${day}T${times.start}/${day}T${times.end ?? times.start}` : `${day}/${nextDay(e.date)}`,
    ctz: 'Africa/Cairo',
  })
  if (e.location) query.set('location', e.location)
  if (details(e)) query.set('details', details(e))
  return `https://calendar.google.com/calendar/render?${query}`
}

const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

// Calendar files allow 75 bytes a line; longer ones continue after a space
function fold(line: string): string {
  let out = ''
  let length = 0
  for (const char of line) {
    const size = new TextEncoder().encode(char).length
    if (length + size > 75) {
      out += '\r\n '
      length = 1
    }
    out += char
    length += size
  }
  return out
}

/** An .ics file that a phone's calendar opens, with a reminder the day before. */
export function calendarFile(e: CalendarEvent, now = new Date()): string {
  const times = parseTimes(e.time)
  const day = compact(e.date)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Clubify//Events//EN',
    'BEGIN:VEVENT',
    `UID:${e.id}@clubify`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    times ? `DTSTART:${day}T${times.start}` : `DTSTART;VALUE=DATE:${day}`,
    times ? (times.end ? `DTEND:${day}T${times.end}` : '') : `DTEND;VALUE=DATE:${nextDay(e.date)}`,
    `SUMMARY:${escapeText(e.title)}`,
    e.location ? `LOCATION:${escapeText(e.location)}` : '',
    details(e) ? `DESCRIPTION:${escapeText(details(e))}` : '',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(e.title)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).map(fold).join('\r\n') + '\r\n'
}
