/**
 * The Discover feed: upcoming events, club posts, open recruitment calls and
 * clubs worth a look, merged and ranked from the cached data. Same ranking as
 * GET /api/feed (server/src/services/feed.service.js); ranking the cache keeps
 * the feed working offline and right after a change.
 */
import type { Announcement, Club, ClubEvent } from '../data/types'
import { getClubs, getPosts, resolveClubId } from './db'

export type DiscoverKind = 'event' | 'post' | 'recruiting' | 'club'

export interface DiscoverItem {
  kind: DiscoverKind
  id: string
  club: Club
  score: number
  /** Days from today: event day or recruitment deadline (0 = today) */
  daysAway?: number
  event?: ClubEvent
  post?: Announcement
}

export const DISCOVER_FILTERS = [
  { id: 'for-you', label: 'For you' },
  { id: 'today', label: 'Today' },
  { id: 'events', label: 'Events' },
  { id: 'recruiting', label: 'Recruiting' },
  { id: 'Technology', label: 'Tech' },
  { id: 'Arts', label: 'Arts' },
  { id: 'Community', label: 'Community' },
  { id: 'Academic', label: 'Academic' },
  { id: 'Business', label: 'Business' },
  { id: 'Media', label: 'Media' },
  { id: 'Sports', label: 'Sports' },
] as const

export type DiscoverFilter = (typeof DISCOVER_FILTERS)[number]['id']

const DAY = 24 * 60 * 60 * 1000

/** Whole days from today (local calendar) to an ISO date or date-time. */
export function daysUntil(iso: string, now = new Date()): number {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  const target = new Date(y, m - 1, d).getTime()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.round((target - today) / DAY)
}

export function buildDiscoverFeed(followedIds: string[] = [], now = new Date()): DiscoverItem[] {
  const clubs = getClubs()
  const followed = new Set(followedIds.map(resolveClubId))
  const clubById = new Map(clubs.map((c) => [c.id, c]))
  const items: DiscoverItem[] = []

  for (const club of clubs) {
    const fav = followed.has(club.id)
    for (const event of club.events) {
      const d = daysUntil(event.date, now)
      if (d < 0) continue
      items.push({ kind: 'event', id: event.id, club, event, daysAway: d, score: (d === 0 ? 100 : 80 - d) + (fav ? 15 : 0) })
    }
    if (club.isRecruiting) {
      // A club that hasn't set a deadline is still open, just with no date
      const d = club.recruitmentDeadline ? daysUntil(club.recruitmentDeadline, now) : undefined
      if (d === undefined || d >= 0) {
        const urgency = d === undefined ? 45 : d <= 3 ? 90 : 60 - d / 2
        items.push({ kind: 'recruiting', id: `recruiting-${club.id}`, club, daysAway: d, score: urgency + (fav ? 10 : 0) })
      }
    }
    if (!fav) items.push({ kind: 'club', id: `club-${club.id}`, club, score: 30 })
  }

  for (const post of getPosts()) {
    if (post.targetAudience === 'Members') continue
    const club = clubById.get(resolveClubId(post.clubId))
    if (!club) continue
    const age = Math.max(0, -daysUntil(post.createdAt, now))
    items.push({ kind: 'post', id: post.id, club, post, score: Math.max(20, 70 - age / 3) + (followed.has(club.id) ? 15 : 0) })
  }

  items.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
  return mixKinds(items)
}

// Keeps the grid varied: a card loses points for each card of the same kind
// among the last four placed, so events, posts and clubs interleave.
function mixKinds(sorted: DiscoverItem[]): DiscoverItem[] {
  const left = [...sorted]
  const out: DiscoverItem[] = []
  while (left.length) {
    const recent = out.slice(-4).map((i) => i.kind)
    let best = 0
    let bestScore = -Infinity
    for (let i = 0; i < Math.min(left.length, 30); i++) {
      const s = left[i].score - 12 * recent.filter((k) => k === left[i].kind).length
      if (s > bestScore) { bestScore = s; best = i }
    }
    out.push(left.splice(best, 1)[0])
  }
  return out
}

export function filterDiscover(items: DiscoverItem[], filter: DiscoverFilter): DiscoverItem[] {
  switch (filter) {
    case 'for-you': return items
    case 'today': return items.filter((i) => i.kind === 'event' && i.daysAway === 0)
    case 'events': return items.filter((i) => i.kind === 'event').sort((a, b) => (a.daysAway ?? 0) - (b.daysAway ?? 0))
    case 'recruiting': return items.filter((i) => i.kind === 'recruiting').sort((a, b) => (a.daysAway ?? 9999) - (b.daysAway ?? 9999))
    default: return items.filter((i) => i.club.category.toLowerCase() === filter.toLowerCase())
  }
}

/** Events happening today, for the orange "Live now" strip. */
export function todaysEvents(items: DiscoverItem[]): DiscoverItem[] {
  return items.filter((i) => i.kind === 'event' && i.daysAway === 0)
}
