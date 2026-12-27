import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { X, MapPin, Clock, Heart, Check, CalendarPlus, Users } from 'lucide-react'
import type { DiscoverItem } from '../../lib/discover'
import { DiscoverCard } from './DiscoverCard'
import { categoryEmoji, closesLabel, dayLabel } from './cardHelpers'
import { clubGradient } from '../../lib/clubColors'
import { cn } from '../../lib/utils'
import { ClubLogo } from '../shared/ClubLogo'
import { PostFiles } from '../shared/PostFiles'

interface Props {
  item: DiscoverItem
  related: DiscoverItem[]
  saved: boolean
  joined: boolean
  canAct: boolean
  isSaved: (i: DiscoverItem) => boolean
  isJoined: (clubId: string) => boolean
  onSave: () => void
  onToggleJoin: () => void
  onOpen: (i: DiscoverItem) => void
  onClose: () => void
}

/** A Google Calendar link for an event (opens in a new tab). */
function calendarLink(item: DiscoverItem): string {
  const e = item.event!
  const day = e.date.slice(0, 10).replace(/-/g, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${day}/${day}`,
    details: `${e.description}\n\n${item.club.name} · via Clubify`,
    location: e.location ? `${e.location}, GUC` : 'German University in Cairo',
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

export function DiscoverDetail({ item, related, saved, joined, canAct, isSaved, isJoined, onSave, onToggleJoin, onOpen, onClose }: Props) {
  const navigate = useNavigate()
  const { club } = item
  const [imgFailed, setImgFailed] = useState(false)
  const photo = item.kind === 'event' ? undefined : item.post?.imageUrl || club.coverImage
  const title = item.event?.title ?? item.post?.title ?? (item.kind === 'recruiting' ? `${club.name} is recruiting` : club.name)
  const body = item.event?.description ?? item.post?.body ?? (item.kind === 'recruiting' ? club.whoShouldJoin || club.description : club.description)

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      className="absolute inset-0 z-40 phone-scroll bg-background"
    >
      {/* Hero */}
      <div className="relative h-[340px]" style={{ background: clubGradient(club) }}>
        {photo && !imgFailed ? (
          <img src={photo} alt="" onError={() => setImgFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
        ) : item.kind !== 'event' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <ClubLogo src={club.logo} alt="" className="w-24 h-24 rounded-3xl shadow-lg" fallback={null} />
          </div>
        )}
        {photo && !imgFailed && <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-12 left-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
        >
          <X size={20} />
        </button>
        {item.kind === 'event' && (
          <span className="absolute top-12 right-4 text-6xl" aria-hidden>{categoryEmoji(club.category)}</span>
        )}
        <div className="absolute bottom-0 inset-x-0 p-5 text-white">
          {item.kind === 'event' && (
            <span className={cn(
              'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold font-body uppercase tracking-wide mb-2',
              item.daysAway === 0 ? 'bg-signal text-ink-fixed ring-2 ring-white' : 'bg-white/20'
            )}>
              {dayLabel(item.event!.date, item.daysAway)} · {item.event!.type}
            </span>
          )}
          {item.kind === 'recruiting' && (
            <span className={cn(
              'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold font-body mb-2',
              (item.daysAway ?? 9) <= 3 ? 'bg-signal text-ink-fixed' : 'bg-white/20'
            )}>
              {closesLabel(item.daysAway)}
            </span>
          )}
          <h2 className="text-2xl font-black font-display leading-tight text-balance">{title}</h2>
        </div>
      </div>

      <div className="px-5 pt-4 pb-28 space-y-5">
        {/* Club row */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/student/clubs/${club.slug}`)}
            className="flex items-center gap-3 flex-1 min-w-0 text-left"
          >
            <ClubLogo
              src={club.logo}
              alt=""
              className="w-11 h-11 rounded-xl flex-shrink-0 border border-border"
              fallback={<span className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0 bg-brand-tint" aria-hidden>{categoryEmoji(club.category)}</span>}
            />
            <span className="min-w-0">
              <span className="block text-sm font-bold font-body text-ink truncate">{club.name}</span>
              <span className="flex items-center gap-1 text-[11px] font-body text-ink-muted">
                <Users size={11} />{club.memberCount}+ members · {club.category}
              </span>
            </span>
          </button>
          {canAct && (
            <button
              type="button"
              onClick={onToggleJoin}
              className={cn(
                'px-4 py-2 rounded-full text-xs font-bold font-body flex items-center gap-1 flex-shrink-0',
                joined ? 'bg-accent text-ink-fixed' : 'bg-brand text-on-brand'
              )}
            >
              {joined ? <><Check size={13} />Joined</> : 'Join'}
            </button>
          )}
        </div>

        {/* Event facts */}
        {item.kind === 'event' && (
          <div className="rounded-2xl p-4 bg-surface border border-border space-y-2 text-sm font-body text-ink">
            {item.event!.time && <p className="flex items-center gap-2"><Clock size={15} className="text-brand-text" />{dayLabel(item.event!.date, item.daysAway)}, {item.event!.time}</p>}
            {item.event!.location && <p className="flex items-center gap-2"><MapPin size={15} className="text-brand-text" />{item.event!.location}</p>}
          </div>
        )}

        {body && <p className="text-sm leading-relaxed font-body text-ink-muted whitespace-pre-line">{body}</p>}
        {item.kind === 'post' && <PostFiles key={item.post!.id} post={item.post!} />}
        {item.kind === 'post' && item.post!.author && (
          <p className="text-[11px] font-body text-ink-subtle">
            Posted by {item.post!.author} · {new Date(item.post!.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {item.kind === 'event' && (
            <>
              {canAct && (
                <button
                  type="button"
                  onClick={onSave}
                  aria-pressed={saved}
                  className={cn(
                    'flex-1 py-3 rounded-2xl text-sm font-bold font-body flex items-center justify-center gap-1.5',
                    saved ? 'bg-accent text-ink-fixed' : 'bg-brand text-on-brand'
                  )}
                >
                  {saved ? <><Check size={16} />I'm going</> : "I'm going"}
                </button>
              )}
              <a
                href={calendarLink(item)}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3 rounded-2xl text-sm font-bold font-body flex items-center justify-center gap-1.5 bg-surface border border-border text-ink"
              >
                <CalendarPlus size={16} />Add to calendar
              </a>
            </>
          )}
          {item.kind === 'post' && canAct && (
            <button
              type="button"
              onClick={onSave}
              aria-pressed={saved}
              className={cn(
                'flex-1 py-3 rounded-2xl text-sm font-bold font-body flex items-center justify-center gap-1.5',
                saved ? 'bg-accent text-ink-fixed' : 'bg-surface border border-border text-ink'
              )}
            >
              <Heart size={16} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save'}
            </button>
          )}
          {item.kind === 'recruiting' && (
            <button
              type="button"
              onClick={() => navigate(`/student/apply/${club.id}`)}
              className="flex-1 py-3 rounded-2xl text-sm font-bold font-body bg-brand text-on-brand"
            >
              Apply to {club.name.replace(/^GUC\s+/, '')}
            </button>
          )}
          {item.kind === 'club' && (
            <button
              type="button"
              onClick={() => navigate(`/student/clubs/${club.slug}`)}
              className="flex-1 py-3 rounded-2xl text-sm font-bold font-body bg-brand text-on-brand"
            >
              See the club
            </button>
          )}
        </div>

        {/* More like this */}
        {related.length > 0 && (
          <div>
            <h3 className="text-base font-black font-display text-ink mb-3">More like this</h3>
            <div className="grid grid-cols-2 gap-3 items-start">
              {related.map((r, i) => (
                <DiscoverCard
                  key={r.id}
                  item={r}
                  index={i}
                  saved={isSaved(r)}
                  joined={isJoined(r.club.id)}
                  onOpen={() => onOpen(r)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
