/**
 * What the Events tab shows: university events and club events in one list.
 * Nothing is filled in here: a detail the source didn't give stays empty.
 */
import type { Club, EventGenre, Sport, Team } from '../data/types'
import { getCampusEvents, getClub, getEvents, resolveClubId } from './db'
import { daysUntil } from './discover'

export interface ListedEvent {
  id: string
  title: string
  date: string
  time: string
  location: string
  description: string
  genre?: EventGenre
  sport?: Sport
  team?: Team
  signupDeadline?: string
  link?: string
  /** Set for a club's event; university events have none */
  club?: Club
}

export const SPORTS: Sport[] = ['Football', 'Basketball', 'Other']

export const GENRES: EventGenre[] = ['Technical', 'Fun', 'Career', 'Sports', 'Other']

const GENRE_COLOURS: Record<EventGenre, [string, string]> = {
  Technical: ['#1158C7', '#0A357F'],
  Fun:       ['#B23A78', '#6B1F4A'],
  Career:    ['#17899B', '#0A3F48'],
  Sports:    ['#1E8A5F', '#0F4D3A'],
  Other:     ['#4B2BEE', '#2B2A8C'],
}

export function genreGradient(genre: EventGenre = 'Other'): string {
  const [top, bottom] = GENRE_COLOURS[genre]
  return `linear-gradient(160deg, ${top} 0%, ${bottom} 100%)`
}

export function allEvents(): ListedEvent[] {
  const clubEvents = getEvents().map((e) => ({ ...e, club: getClub(resolveClubId(e.clubId)) }))
  return [...getCampusEvents(), ...clubEvents]
}

/** How long a finished event stays in the Events tab. It is hidden, not deleted. */
const KEEP_DAYS = 30

export const isOver = (date: string) => daysUntil(date) < 0
export const isGone = (date: string) => daysUntil(date) < -KEEP_DAYS

/** Today and later, soonest first. */
export function comingUp(events: ListedEvent[]): ListedEvent[] {
  return events.filter((e) => daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))
}

/** Over in the last 30 days, the latest first. */
export function missed(events: ListedEvent[]): ListedEvent[] {
  return events.filter((e) => isOver(e.date) && !isGone(e.date)).sort((a, b) => b.date.localeCompare(a.date))
}

/** "Thursday 17 December 2026"; month 'short' gives "Thursday 17 Dec 2026". */
export function fullDate(date: string, month: 'short' | 'long' = 'long'): string {
  const day = new Date(`${date.slice(0, 10)}T12:00:00`)
  const part = (options: Intl.DateTimeFormatOptions) => day.toLocaleDateString('en-GB', options)
  return `${part({ weekday: 'long' })} ${day.getDate()} ${part({ month })} ${day.getFullYear()}`
}
