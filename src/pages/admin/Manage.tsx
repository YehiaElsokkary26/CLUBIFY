import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Globe, Plus, Save, ChevronDown, ChevronUp, X, Trash2 } from 'lucide-react'
import { InstagramIcon, FacebookIcon, LinkedinIcon, TikTokIcon } from '../../components/shared/SocialIcons'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/shared/Toast'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { getClub, updateClub, addEvent, getEvents, removeEvent } from '../../lib/db'
import { cn } from '../../lib/utils'
import type { ClubEvent } from '../../data/types'

interface SpotlightEdit {
  title: string
  subtitle: string
  description: string
  image: string
}

interface MemberEdit {
  name: string
  role: string
  quote: string
  avatar: string
}

function Section({ id, title, expanded, onExpand, children }: {
  id: string; title: string; expanded: string | null; onExpand: (id: string | null) => void; children: React.ReactNode
}) {
  const { isDark } = useTheme()
  const open = expanded === id
  return (
    <div className={cn('rounded-2xl overflow-hidden shadow-sm', isDark ? 'bg-[#2A201A]' : 'bg-[#FFFFFF]')}>
      <button
        onClick={() => onExpand(open ? null : id)}
        className={cn('w-full flex items-center justify-between px-5 py-4', isDark ? 'border-b border-[#362A22]' : open ? 'border-b border-[#F6E7DD]' : '')}
      >
        <span className={cn('text-sm font-bold font-body', isDark ? 'text-white' : 'text-[#1C120D]')}>{title}</span>
        {open ? <ChevronUp size={16} className={isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]'} /> : <ChevronDown size={16} className={isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]'} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Field({ label, value, onChange, textarea }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean }) {
  const { isDark } = useTheme()
  return (
    <div>
      <label className={cn('text-xs font-semibold font-body mb-1 block', isDark ? 'text-[#A8978B]' : 'text-[#5C5650]')}>{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className={cn('w-full px-3 py-2.5 rounded-xl text-sm font-body outline-none border resize-none', isDark ? 'bg-[#362A22] border-[#46372D] text-white' : 'bg-[#FFFFFF] border-[#F0D8C8] text-[#1C120D]')}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn('w-full px-3 py-2.5 rounded-xl text-sm font-body outline-none border', isDark ? 'bg-[#362A22] border-[#46372D] text-white' : 'bg-[#FFFFFF] border-[#F0D8C8] text-[#1C120D]')}
        />
      )}
    </div>
  )
}

export function AdminManage() {
  const { isDark } = useTheme()
  const { toast } = useToast()
  const { user } = useAuth()
  const adminClub = getClub(user?.managedClubId ?? '') ?? undefined

  const [spotlight, setSpotlight] = useLocalStorage<SpotlightEdit>('admin_spotlight', {
    title: adminClub?.spotlightContent.clubOfWeek?.title || 'Club of the Week',
    subtitle: adminClub?.spotlightContent.clubOfWeek?.subtitle || adminClub?.name || '',
    description: adminClub?.spotlightContent.clubOfWeek?.description || adminClub?.description || '',
    image: adminClub?.spotlightContent.clubOfWeek?.image || adminClub?.coverImage || '',
  })

  const [memberEdit, setMemberEdit] = useLocalStorage<MemberEdit>('admin_member_month', {
    name: adminClub?.spotlightContent.memberOfMonth?.name || '',
    role: adminClub?.spotlightContent.memberOfMonth?.role || '',
    quote: adminClub?.spotlightContent.memberOfMonth?.quote || '',
    avatar: adminClub?.spotlightContent.memberOfMonth?.avatar || '',
  })

  const [events, setEvents] = useState<ClubEvent[]>(() => getEvents(adminClub?.id))
  const [socialLinks, setSocialLinks] = useLocalStorage('admin_socials', adminClub?.socialLinks ?? {})
  const [expandedSection, setExpandedSection] = useState<string | null>('spotlight')

  const [newEvent, setNewEvent] = useState<Partial<ClubEvent>>({ type: 'Workshop', clubId: adminClub?.id ?? '' })
  const [showEventForm, setShowEventForm] = useState(false)

  return (
    <div className="phone-scroll h-[844px] pb-24" style={{ background: isDark ? '#1C120D' : '#FFF8F3' }}>
      <div className={cn('pt-12 pb-4 px-5', isDark ? 'bg-[#1C120D]' : 'bg-[#FFF8F3]')}>
        <h1 className={cn('text-2xl font-black font-display tracking-wide', isDark ? 'text-white' : 'text-[#1C120D]')}>Manage Content</h1>
        <p className={cn('text-xs mt-1 font-body', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>Editing: {adminClub?.name ?? '—'}</p>
      </div>

      <div className="px-5 space-y-3">
        {/* Club of the Week */}
        <Section id="spotlight" title="⭐ Club of the Week" expanded={expandedSection} onExpand={setExpandedSection}>
          <div className="space-y-3">
            <Field label="Title" value={spotlight.title} onChange={(v) => setSpotlight((s) => ({ ...s, title: v }))} />
            <Field label="Subtitle" value={spotlight.subtitle} onChange={(v) => setSpotlight((s) => ({ ...s, subtitle: v }))} />
            <Field label="Description" value={spotlight.description} onChange={(v) => setSpotlight((s) => ({ ...s, description: v }))} textarea />
            <Field label="Image URL" value={spotlight.image} onChange={(v) => setSpotlight((s) => ({ ...s, image: v }))} />
            {spotlight.image && <img src={spotlight.image} alt="preview" className="w-full h-32 object-cover rounded-xl" loading="lazy" />}
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => {
              if (adminClub) {
                updateClub(adminClub.id, {
                  spotlightContent: {
                    ...adminClub.spotlightContent,
                    clubOfWeek: { title: spotlight.title, subtitle: spotlight.subtitle, description: spotlight.description, image: spotlight.image },
                  },
                })
              }
              toast('Club spotlight saved!', 'success')
            }}
              className="w-full py-3 rounded-xl bg-[#EA580C] text-white text-sm font-bold font-body flex items-center justify-center gap-2">
              <Save size={14} /> Save Changes
            </motion.button>
          </div>
        </Section>

        {/* Member of the Month */}
        <Section id="member" title="🏆 Member of the Month" expanded={expandedSection} onExpand={setExpandedSection}>
          <div className="space-y-3">
            <Field label="Name" value={memberEdit.name} onChange={(v) => setMemberEdit((m) => ({ ...m, name: v }))} />
            <Field label="Role" value={memberEdit.role} onChange={(v) => setMemberEdit((m) => ({ ...m, role: v }))} />
            <Field label="Quote" value={memberEdit.quote} onChange={(v) => setMemberEdit((m) => ({ ...m, quote: v }))} textarea />
            <Field label="Photo URL" value={memberEdit.avatar} onChange={(v) => setMemberEdit((m) => ({ ...m, avatar: v }))} />
            {memberEdit.avatar && <img src={memberEdit.avatar} alt="preview" className="w-16 h-16 rounded-xl object-cover" />}
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => {
              if (adminClub) {
                updateClub(adminClub.id, {
                  spotlightContent: {
                    ...adminClub.spotlightContent,
                    memberOfMonth: { name: memberEdit.name, role: memberEdit.role, quote: memberEdit.quote, avatar: memberEdit.avatar },
                  },
                })
              }
              toast('Member of the Month saved!', 'success')
            }}
              className="w-full py-3 rounded-xl bg-[#EA580C] text-white text-sm font-bold font-body flex items-center justify-center gap-2">
              <Save size={14} /> Save Changes
            </motion.button>
          </div>
        </Section>

        {/* Events */}
        <Section id="events" title="📅 Events" expanded={expandedSection} onExpand={setExpandedSection}>
          <div className="space-y-3">
            {events.map((ev) => (
              <div key={ev.id} className={cn('flex items-center gap-3 p-3 rounded-xl', isDark ? 'bg-[#362A22]' : 'bg-[#FFFFFF]')}>
                <div className="flex-1">
                  <p className={cn('text-xs font-bold font-body', isDark ? 'text-white' : 'text-[#1C120D]')}>{ev.title}</p>
                  <p className={cn('text-[10px] font-mono', isDark ? 'text-[#A8978B]' : 'text-[#7A6B61]')}>{ev.date} · {ev.location}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#EA580C]/10 text-[#C2410C] text-[10px] font-bold font-body">{ev.type}</span>
                <button
                  onClick={() => {
                    removeEvent(ev.id)
                    setEvents((prev) => prev.filter((e) => e.id !== ev.id))
                    toast('Event removed', 'info')
                  }}
                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            {showEventForm && (
              <div className={cn('p-4 rounded-xl space-y-3 border-2 border-[#EA580C]/20', isDark ? 'bg-[#362A22]' : 'bg-[#FFEDE0]/30')}>
                {['title', 'date', 'time', 'location'].map((f) => (
                  <Field
                    key={f}
                    label={f.charAt(0).toUpperCase() + f.slice(1)}
                    value={(newEvent as Record<string, string>)[f] || ''}
                    onChange={(v) => setNewEvent((e) => ({ ...e, [f]: v }))}
                  />
                ))}
                <div className="flex gap-2">
                  {(['Workshop', 'Social', 'Competition', 'Talk'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setNewEvent((e) => ({ ...e, type: t }))}
                      className={cn('px-2 py-1 rounded-lg text-xs font-semibold font-body', newEvent.type === t ? 'bg-[#EA580C] text-white' : isDark ? 'bg-[#2A201A] text-[#A8978B]' : 'bg-[#FFFFFF] text-[#7A6B61]')}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    if (!newEvent.title || !newEvent.date) { toast('Title and date required', 'error'); return }
                    const ev: ClubEvent = { id: `e${Date.now()}`, clubId: adminClub?.id ?? '', title: newEvent.title!, date: newEvent.date!, time: newEvent.time || '', location: newEvent.location || '', description: '', type: newEvent.type || 'Workshop' }
                    addEvent(ev)
                    setEvents((prev) => [...prev, ev])
                    setNewEvent({ type: 'Workshop', clubId: adminClub?.id ?? '' })
                    setShowEventForm(false)
                    toast('Event added!', 'success')
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-bold font-body"
                >
                  Add Event
                </button>
              </div>
            )}

            <button
              onClick={() => setShowEventForm(!showEventForm)}
              className={cn('w-full py-3 rounded-xl border-2 border-dashed text-sm font-semibold font-body flex items-center justify-center gap-2', isDark ? 'border-[#362A22] text-[#A8978B]' : 'border-[#E6CDBD] text-[#7A6B61]')}
            >
              {showEventForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> Add Event</>}
            </button>
          </div>
        </Section>

        {/* Social Links */}
        <Section id="socials" title="🔗 Social Links" expanded={expandedSection} onExpand={setExpandedSection}>
          <div className="space-y-3">
            {([
              { key: 'instagram', icon: <InstagramIcon size={16} />, label: 'Instagram URL' },
              { key: 'facebook', icon: <FacebookIcon size={16} />, label: 'Facebook URL' },
              { key: 'linkedin', icon: <LinkedinIcon size={16} />, label: 'LinkedIn URL' },
              { key: 'tiktok', icon: <TikTokIcon size={16} />, label: 'TikTok URL' },
              { key: 'website', icon: <Globe size={16} />, label: 'Website URL' },
            ] as const).map(({ key, icon, label }) => (
              <div key={key} className="flex items-center gap-2">
                <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0', isDark ? 'bg-[#362A22] text-[#E6CDBD]' : 'bg-[#FBF0E8] text-[#7A6B61]')}>
                  {icon}
                </div>
                <input
                  value={(socialLinks as Record<string, string>)[key] || ''}
                  onChange={(e) => setSocialLinks((s) => ({ ...s, [key]: e.target.value }))}
                  placeholder={label}
                  className={cn('flex-1 px-3 py-2.5 rounded-xl text-xs font-body outline-none border', isDark ? 'bg-[#362A22] border-[#46372D] text-white' : 'bg-[#FFFFFF] border-[#F0D8C8] text-[#1C120D]')}
                />
              </div>
            ))}
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => {
              if (adminClub) updateClub(adminClub.id, { socialLinks })
              toast('Social links saved!', 'success')
            }}
              className="w-full py-3 rounded-xl bg-[#EA580C] text-white text-sm font-bold font-body flex items-center justify-center gap-2">
              <Save size={14} /> Save Links
            </motion.button>
          </div>
        </Section>
      </div>
    </div>
  )
}
