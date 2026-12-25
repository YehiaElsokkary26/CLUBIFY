const supabase = require('../config/supabase')
const clubsService = require('./clubs.service')
const postsService = require('./posts.service')

// The Discover feed: upcoming events, club posts, open recruitment calls and
// clubs worth a look, merged and ranked. Same ranking as src/lib/discover.ts
// in the app (which ranks the cached copy so the feed also works offline).

const DAY = 24 * 60 * 60 * 1000
const dayStart = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
const daysUntil = (iso, now) => Math.round((Date.parse(String(iso).slice(0, 10)) - dayStart(now)) / DAY)

function buildFeed({ clubs, posts, followedIds = [], now = new Date() }) {
  const followed = new Set(followedIds)
  const clubById = new Map(clubs.map((c) => [c.id, c]))
  const items = []

  for (const c of clubs) {
    for (const e of c.events) {
      const d = daysUntil(e.date, now)
      if (d < 0) continue
      items.push({ kind: 'event', id: e.id, clubId: c.id, date: e.date, daysAway: d, category: c.category, event: e,
        score: (d === 0 ? 100 : 80 - d) + (followed.has(c.id) ? 15 : 0) })
    }
    if (c.isRecruiting) {
      // A club that hasn't set a deadline is still open, just with no date
      const d = c.recruitmentDeadline ? daysUntil(c.recruitmentDeadline, now) : undefined
      const urgency = d === undefined ? 45 : d <= 3 ? 90 : 60 - d / 2
      if (d === undefined || d >= 0) items.push({ kind: 'recruiting', id: `recruiting-${c.id}`, clubId: c.id, date: c.recruitmentDeadline, daysAway: d, category: c.category,
        score: urgency + (followed.has(c.id) ? 10 : 0) })
    }
    if (!followed.has(c.id)) items.push({ kind: 'club', id: `club-${c.id}`, clubId: c.id, category: c.category, score: 30 })
  }
  for (const p of posts) {
    if (p.targetAudience === 'Members') continue
    const club = clubById.get(p.clubId)
    if (!club) continue
    const age = Math.max(0, -daysUntil(p.createdAt, now))
    items.push({ kind: 'post', id: p.id, clubId: p.clubId, date: p.createdAt, category: club.category, post: p,
      score: Math.max(20, 70 - age / 3) + (followed.has(p.clubId) ? 15 : 0) })
  }
  items.sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)))
  return mixKinds(items)
}

// Keeps the grid varied: a card loses points for each card of the same kind
// among the last four placed, so events, posts and clubs interleave.
function mixKinds(sorted) {
  const left = [...sorted]
  const out = []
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

function applyFilter(items, filter) {
  switch (filter) {
    case 'all': case 'for-you': case undefined: return items
    case 'today': return items.filter((i) => i.kind === 'event' && i.daysAway === 0)
    case 'events': return items.filter((i) => i.kind === 'event').sort((a, b) => a.daysAway - b.daysAway)
    case 'recruiting': return items.filter((i) => i.kind === 'recruiting').sort((a, b) => (a.daysAway ?? 9999) - (b.daysAway ?? 9999))
    default: return items.filter((i) => i.category.toLowerCase() === String(filter).toLowerCase())
  }
}

async function getFeed({ filter = 'all', cursor = 0, limit = 20, userId } = {}) {
  const [clubs, posts, follows] = await Promise.all([
    clubsService.listClubs(),
    postsService.listPosts(),
    userId ? supabase.from('club_follows').select('club_id').eq('user_id', userId) : { data: [] },
  ])
  const items = applyFilter(buildFeed({ clubs, posts, followedIds: (follows.data || []).map((f) => f.club_id) }), filter)
  const start = Math.max(0, Number(cursor) || 0)
  const size = Math.min(50, Math.max(1, Number(limit) || 20))
  const page = items.slice(start, start + size)
  return { items: page, nextCursor: start + size < items.length ? start + size : null, total: items.length }
}

module.exports = { getFeed, buildFeed, applyFilter }
