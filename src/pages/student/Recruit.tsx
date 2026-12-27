import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Users } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useRecruitingClubs } from '../../hooks/useClubs'
import { RecruitmentCard } from '../../components/cards/RecruitmentCard'
import { RecruitmentCardSkeleton } from '../../components/shared/LoadingSkeletons'
import { EmptyState } from '../../components/shared/EmptyState'
import { SearchBar } from '../../components/shared/SearchBar'
import { cn } from '../../lib/utils'
import { daysUntil } from '../../lib/discover'
import type { ClubCategory, Recruitment } from '../../data/types'

type SortOption = 'Deadline' | 'Spots' | 'Category'

const CATEGORIES: (ClubCategory | 'All')[] = [
  'All', 'Technology', 'Academic', 'Media', 'Arts', 'Sports', 'Community',
]

export function Recruit() {
  const { isDark } = useTheme()
  const { data: recruitingClubs, isLoading } = useRecruitingClubs()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortOption>('Deadline')
  const [categoryFilter, setCategoryFilter] = useState<ClubCategory | 'All'>('All')

  const recruitments: Recruitment[] = useMemo(() => (recruitingClubs ?? []).map((c) => ({
    id: c.id,
    clubId: c.id,
    clubName: c.name,
    clubLogo: c.logo,
    category: c.category,
    deadline: c.recruitmentDeadline ?? '',
    // 0 means the club hasn't given a number
    spotsLeft: c.spotsLeft ?? 0,
    totalSpots: c.committees.reduce((s, cm) => s + cm.spotsAvailable, 0),
    committees: c.committees,
    urgencyLabel: (c.spotsLeft ?? 0) > 0 && (c.spotsLeft ?? 0) <= 5 ? 'Only a few spots left!' : undefined,
  })), [recruitingClubs])

  const filtered = useMemo(() => {
    let list = recruitments.filter((r) =>
      search === '' ||
      r.clubName.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase())
    )

    const byName = (a: Recruitment, b: Recruitment) => a.clubName.localeCompare(b.clubName)

    if (sort === 'Deadline') {
      // Open until the end of its deadline day; clubs without a date go last
      list = list.filter((r) => !r.deadline || daysUntil(r.deadline) >= 0)
      list = [...list].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999') || byName(a, b))
    } else if (sort === 'Spots') {
      list = [...list].sort((a, b) => (a.spotsLeft || Infinity) - (b.spotsLeft || Infinity) || byName(a, b))
    } else {
      if (categoryFilter !== 'All') {
        list = list.filter((r) => r.category === categoryFilter)
      }
      list = [...list].sort(byName)
    }

    return list
  }, [search, sort, categoryFilter, recruitments])

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-24" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div className="sticky top-0 z-20 pt-12 pb-3 px-5 bg-band rounded-b-[28px] dark:rounded-none">
        <div className="flex items-center justify-between mb-1">
          <h1 className={cn('text-2xl font-black', isDark ? 'text-white' : 'text-on-band')}>Open Recruitments</h1>
          <span className={cn('px-3 py-1 rounded-full text-xs font-bold', 'bg-signal text-ink-fixed')}>
            {filtered.length} open
          </span>
        </div>
        <p className={cn('text-xs mb-4', isDark ? 'text-ink-subtle' : 'text-on-band')}>
          Clubs taking applications now.
        </p>
        <SearchBar value={search} onChange={setSearch} placeholder="Search clubs..." className="mb-3" />

        {/* Sort pills */}
        <div className="flex gap-2 mb-2">
          <span className={cn('text-xs font-semibold self-center', isDark ? 'text-ink-subtle' : 'text-on-band')}>Sort:</span>
          {(['Deadline', 'Spots', 'Category'] as SortOption[]).map((s) => (
            <button
              key={s}
              onClick={() => setSort(s)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-semibold transition-all',
                sort === s ? 'bg-chip-on text-chip-on-text' : isDark ? 'bg-surface text-ink-subtle' : 'bg-[#FFFFFF] text-ink-muted shadow-sm'
              )}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Category picker — only shown when sort = 'Category' */}
        {sort === 'Category' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="flex gap-2 overflow-x-auto pb-1 scrollbar-none"
            style={{ scrollbarWidth: 'none' }}
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all',
                  categoryFilter === cat
                    ? isDark ? 'bg-brand text-white' : 'bg-chip-on text-chip-on-text'
                    : isDark ? 'bg-surface text-ink-subtle' : 'bg-[#FFFFFF] text-ink-muted shadow-sm'
                )}
              >
                {cat}
              </button>
            ))}
          </motion.div>
        )}
      </div>

      <div className="px-5 space-y-3 pt-4 dark:pt-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <RecruitmentCardSkeleton key={i} />)
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={28} className="text-ink-subtle" />}
            title={sort === 'Deadline' ? 'No active recruitments' : 'No clubs found'}
            description={
              sort === 'Deadline'
                ? 'No club has recruitment listed as open right now.'
                : sort === 'Category' && categoryFilter !== 'All'
                ? `No clubs in "${categoryFilter}" are currently recruiting.`
                : 'Check back soon — clubs open recruitment at the start of each semester.'
            }
          />
        ) : (
          filtered.map((r, i) => (
            <RecruitmentCard key={r.id} recruitment={r} index={i} />
          ))
        )}
      </div>
    </div>
  )
}
