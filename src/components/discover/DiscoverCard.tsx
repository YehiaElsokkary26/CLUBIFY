import { useState } from 'react'
import { motion } from 'framer-motion'
import { Heart, MapPin, Clock, Users } from 'lucide-react'
import type { DiscoverItem } from '../../lib/discover'
import { cn } from '../../lib/utils'
import { cardRatio, categoryEmoji, closesLabel, dayLabel } from './cardHelpers'
import { clubGradient } from '../../lib/clubColors'
import { ClubLogo } from '../shared/ClubLogo'

function Photo({ src, alt, background, logo }: { src?: string; alt: string; background: string; logo?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="absolute inset-0" style={{ background }}>
      {src && !failed ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-x-0 top-[18%] flex justify-center">
          <ClubLogo src={logo} alt="" className="w-20 h-20 rounded-2xl shadow-md" fallback={null} />
        </div>
      )}
    </div>
  )
}

interface CardProps {
  item: DiscoverItem
  saved: boolean
  joined: boolean
  onOpen: () => void
  onSave?: () => void
  index: number
}

export function DiscoverCard({ item, saved, joined, onOpen, onSave, index }: CardProps) {
  const { club } = item
  const short = club.name.replace(/^GUC\s+/, '')

  const saveButton = onSave && (item.kind === 'event' || item.kind === 'post') && (
    <button
      type="button"
      aria-label={saved ? 'Remove from saved' : 'Save'}
      aria-pressed={saved}
      onClick={(e) => { e.stopPropagation(); onSave() }}
      className={cn(
        'w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors',
        saved ? 'bg-accent text-ink-fixed' : 'bg-black/35 text-white'
      )}
    >
      <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04 }}
      whileTap={{ scale: 0.97 }}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen() }}
      tabIndex={0}
      role="button"
      aria-label={item.event?.title ?? item.post?.title ?? club.name}
      className="cursor-pointer select-none"
    >
      {item.kind === 'recruiting' ? (
        // Recruiting call: a tinted ticket, no photo
        <div className="rounded-2xl p-3.5 border border-border bg-surface shadow-sm">
          <span className={cn(
            'inline-block px-2 py-0.5 rounded-full text-[10px] font-bold font-body',
            (item.daysAway ?? 9) <= 3 ? 'bg-signal text-ink-fixed' : 'bg-brand-tint text-ink'
          )}>
            {closesLabel(item.daysAway)}
          </span>
          <p className="mt-2.5 text-sm font-bold font-display leading-snug text-ink">{short} is recruiting</p>
          {(club.committees.length > 0 || !!club.spotsLeft) && (
            <p className="mt-1 text-[11px] font-body text-ink-muted">
              {[
                club.committees.length > 0 && `${club.committees.length} committees`,
                !!club.spotsLeft && `${club.spotsLeft} spots left`,
              ].filter(Boolean).join(' · ')}
            </p>
          )}
          <p className="mt-2.5 text-[11px] font-bold font-body text-brand-text">Apply now →</p>
        </div>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-2xl shadow-sm" style={{ aspectRatio: cardRatio(item) }}>
            {item.kind === 'event' ? (
              // Event poster: big day, title, place
              <div className="absolute inset-0 flex flex-col p-3.5 text-white" style={{ background: clubGradient(club) }}>
                <div className="flex items-start justify-between gap-2">
                  <span className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-bold font-body uppercase tracking-wide',
                    item.daysAway === 0 ? 'bg-signal text-ink-fixed ring-2 ring-white' : 'bg-white/20 text-white'
                  )}>
                    {dayLabel(item.event!.date, item.daysAway)}
                  </span>
                  {saveButton}
                </div>
                <span className="mt-auto text-4xl leading-none" aria-hidden>{categoryEmoji(club.category)}</span>
                <p className="mt-2 text-[15px] font-bold font-display leading-tight line-clamp-4">{item.event!.title}</p>
                <div className="mt-2 space-y-0.5 text-[10px] font-body text-white/80">
                  {item.event!.time && <p className="flex items-center gap-1"><Clock size={10} />{item.event!.time}</p>}
                  {item.event!.location && <p className="flex items-center gap-1 line-clamp-1"><MapPin size={10} />{item.event!.location}</p>}
                </div>
              </div>
            ) : (
              <>
                <Photo src={item.post?.imageUrl || club.coverImage} alt="" background={clubGradient(club)} logo={club.logo} />
                {/* Shade only over photos, so a club's colour stays true */}
                {(item.post?.imageUrl || club.coverImage) && <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
                  {item.kind === 'club' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-body bg-accent text-ink-fixed">
                      Suggested for you
                    </span>
                  ) : <span />}
                  {saveButton}
                </div>
                <div className="absolute bottom-0 inset-x-0 p-3 text-white">
                  {item.kind === 'club' ? (
                    <>
                      <p className="text-[15px] font-bold font-display leading-tight">{short}</p>
                      <p className="mt-0.5 text-[10px] font-body text-white/80 flex items-center gap-1">
                        <Users size={10} />{club.memberCount}+ members · {club.category}
                      </p>
                    </>
                  ) : (
                    <p className="text-[13px] font-bold font-display leading-snug line-clamp-3">{item.post!.title}</p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Club line under the pin */}
          <div className="flex items-center gap-1.5 mt-1.5 px-0.5">
            <ClubLogo
              src={club.logo}
              alt=""
              className="w-5 h-5 rounded-md flex-shrink-0 border border-border"
              fallback={<span className="w-5 h-5 rounded-md flex items-center justify-center text-[11px] flex-shrink-0 bg-brand-tint" aria-hidden>{categoryEmoji(club.category)}</span>}
            />
            <p className="text-[11px] font-semibold font-body truncate flex-1 text-ink-muted">{short}</p>
            {joined && <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" title="You follow this club" />}
          </div>
        </>
      )}
    </motion.article>
  )
}
