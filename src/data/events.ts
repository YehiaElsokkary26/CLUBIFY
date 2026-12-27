import type { ClubEvent } from './types'
import { getEvents } from '../lib/db'
import { daysUntil } from '../lib/discover'

export const getUpcomingEvents = (limit?: number): ClubEvent[] => {
  // By calendar day, so an event stays listed on its own day
  const upcoming = getEvents()
    .filter((e) => daysUntil(e.date) >= 0)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  return limit ? upcoming.slice(0, limit) : upcoming
}

export const getEventsByClub = (clubId: string): ClubEvent[] =>
  getEvents(clubId)
