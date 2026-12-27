import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Search, ChevronRight, Compass, GraduationCap } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'
import { useToast } from '../../components/shared/Toast'
import { DiscoverCard } from '../../components/discover/DiscoverCard'
import { cardWeight } from '../../components/discover/cardHelpers'
import { DiscoverDetail } from '../../components/discover/DiscoverDetail'
import {
  DISCOVER_FILTERS, buildDiscoverFeed, filterDiscover, todaysEvents,
  type DiscoverFilter, type DiscoverItem,
} from '../../lib/discover'
import { getSaves, resolveClubId, toggleSave } from '../../lib/db'
import { cn } from '../../lib/utils'

const PAGE = 12

function saveKey(item: DiscoverItem): string | null {
  return item.kind === 'event' || item.kind === 'post' ? `${item.kind}:${item.id}` : null
}

// Splits cards into two columns, each card going to the shorter column, so
// the grid stays balanced like a pinboard.
function toColumns(items: DiscoverItem[]): [DiscoverItem[], DiscoverItem[]] {
  const cols: [DiscoverItem[], DiscoverItem[]] = [[], []]
  const height = [0, 0]
  for (const item of items) {
    const c = height[0] <= height[1] ? 0 : 1
    cols[c].push(item)
    height[c] += cardWeight(item)
  }
  return cols
}

export function Home() {
  const navigate = useNavigate()
  const { user, isGuest, joinClub, leaveClub } = useAuth()
  const { unreadCount } = useNotifications()
  const { toast } = useToast()

  const [filter, setFilter] = useState<DiscoverFilter>('for-you')
  const [shown, setShown] = useState(PAGE)
  const [saves, setSaves] = useState<string[]>(() => getSaves())
  const [open, setOpen] = useState<DiscoverItem | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const joined = useMemo(() => new Set((user?.joinedClubs ?? []).map(resolveClubId)), [user?.joinedClubs])
  const allItems = useMemo(() => buildDiscoverFeed([...joined]), [joined])
  const items = useMemo(() => filterDiscover(allItems, filter), [allItems, filter])
  const live = useMemo(() => todaysEvents(allItems), [allItems])
  const [left, right] = useMemo(() => toColumns(items.slice(0, shown)), [items, shown])

  const canAct = !!user && !isGuest
  const isSaved = (i: DiscoverItem) => { const k = saveKey(i); return !!k && saves.includes(k) }
  const isJoined = (clubId: string) => joined.has(clubId)

  // Endless scroll: show the next page when the bottom marker comes into view
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setShown((n) => Math.min(n + PAGE, items.length)) },
      { root: scrollRef.current, rootMargin: '400px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [items.length])

  const pickFilter = (f: DiscoverFilter) => {
    setFilter(f)
    setShown(PAGE)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const onSave = (item: DiscoverItem) => {
    if (!canAct) { toast('Sign in to save events and posts', 'info'); return }
    if (item.kind !== 'event' && item.kind !== 'post') return
    const now = toggleSave(item.kind, item.id)
    setSaves(getSaves())
    if (item.kind === 'event') toast(now ? "You're going! Saved to your profile" : 'Removed from your plans', 'success')
    else toast(now ? 'Saved to your profile' : 'Removed from saved', 'success')
  }

  const onToggleJoin = (clubId: string) => {
    if (!canAct) { toast('Sign in to join clubs', 'info'); return }
    if (joined.has(clubId)) { leaveClub(clubId); toast('Left the club', 'success') }
    else { joinClub(clubId); toast('Joined! Their posts now show up first', 'success') }
  }

  const related = open
    ? allItems.filter((i) => i.id !== open.id && i.kind !== 'recruiting' && i.club.category === open.club.category).slice(0, 4)
    : []

  return (
    <div className="relative h-[var(--screen-h)]">
      <div ref={scrollRef} className="phone-scroll h-[var(--screen-h)] pb-28 bg-background">
        {/* Top bar */}
        <header className="sticky top-0 z-20 px-5 pt-12 pb-3 dark:pb-2 bg-band rounded-b-[28px] dark:rounded-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest font-body text-band-eyebrow">Clubify</p>
              <h1 className="text-2xl font-black font-display leading-tight text-on-band">Discover GUC</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Search clubs"
                onClick={() => navigate('/student/clubs')}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-surface shadow-sm text-ink"
              >
                <Search size={19} />
              </button>
              <button
                type="button"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                onClick={() => navigate('/student/notifications')}
                className="relative w-10 h-10 rounded-full flex items-center justify-center bg-surface shadow-sm text-ink"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-signal text-ink-fixed text-[10px] font-bold font-body flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex gap-2 mt-3 -mx-5 px-5 overflow-x-auto events-hscroll pb-1" role="tablist" aria-label="Filter the feed">
            {DISCOVER_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => pickFilter(f.id)}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-xs font-bold font-body whitespace-nowrap transition-colors flex-shrink-0',
                  filter === f.id ? 'bg-chip-on text-chip-on-text' : 'bg-surface text-ink-muted border border-border'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </header>

        <div className="px-4 pt-3 dark:pt-0 space-y-3">
          {/* Happening today strip (orange = happening now) */}
          {live.length > 0 && filter !== 'today' && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => (live.length === 1 ? setOpen(live[0]) : pickFilter('today'))}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-signal-tint text-left"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-signal pulse-dot flex-shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-widest font-body text-ink">Today on campus</span>
                <span className="block text-sm font-bold font-body text-ink truncate">
                  {live.length === 1
                    ? `${live[0].event!.title}${live[0].event!.location ? ` · ${live[0].event!.location}` : ''}`
                    : `${live.length} events happening today`}
                </span>
              </span>
              <ChevronRight size={16} className="text-ink-muted flex-shrink-0" />
            </motion.button>
          )}

          {(filter === 'for-you' || filter === 'events') && (
            <button
              type="button"
              onClick={() => navigate('/student/ushering')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface border border-border text-left"
            >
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

          {/* Pinboard */}
          {items.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 items-start">
              {[left, right].map((col, c) => (
                <div key={c} className="space-y-3 min-w-0">
                  {col.map((item, i) => (
                    <DiscoverCard
                      key={item.id}
                      item={item}
                      index={i * 2 + c}
                      saved={isSaved(item)}
                      joined={isJoined(item.club.id)}
                      onOpen={() => setOpen(item)}
                      onSave={() => onSave(item)}
                    />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-6">
              <Compass size={36} className="mx-auto text-ink-subtle" />
              <p className="mt-3 text-sm font-bold font-body text-ink">
                {filter === 'today' ? 'Nothing on campus today' : 'Nothing here yet'}
              </p>
              <p className="mt-1 text-xs font-body text-ink-muted">Try another filter, or check back soon.</p>
              <button type="button" onClick={() => pickFilter('for-you')} className="mt-4 px-4 py-2 rounded-full text-xs font-bold font-body bg-brand text-on-brand">
                Show everything
              </button>
            </div>
          )}

          <div ref={sentinelRef} className="h-1" />
          {items.length > 0 && shown >= items.length && (
            <p className="text-center text-[11px] font-body text-ink-subtle py-4">You're all caught up ✨</p>
          )}
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <DiscoverDetail
            key={open.id}
            item={open}
            related={related}
            saved={isSaved(open)}
            joined={isJoined(open.club.id)}
            canAct={canAct}
            isSaved={isSaved}
            isJoined={isJoined}
            onSave={() => onSave(open)}
            onToggleJoin={() => onToggleJoin(open.club.id)}
            onOpen={(i) => setOpen(i)}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
