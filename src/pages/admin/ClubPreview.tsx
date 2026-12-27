import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Eye, Edit3, Globe, Camera, Save, X, Plus } from 'lucide-react'
import { InstagramIcon, FacebookIcon, LinkedinIcon, TikTokIcon } from '../../components/shared/SocialIcons'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/shared/Toast'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { getClub, updateClub } from '../../lib/db'
import { PICTURE_SIZE, uploadPicture } from '../../lib/pictures'
import { cn } from '../../lib/utils'
import type { SocialLinks, ClubCategory } from '../../data/types'
import { clubGradient } from '../../lib/clubColors'

interface ClubProfileEdit {
  name: string
  category: ClubCategory
  description: string
  mission: string
  contactEmail: string
  logo: string
  coverImage: string
  isRecruiting: boolean
  tags: string[]
}

const categories: ClubCategory[] = ['Media', 'Business', 'Academic', 'Arts', 'Sports', 'Community', 'Technology']

function Field({ label, value, onChange, placeholder, textarea, rows }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; textarea?: boolean; rows?: number
}) {
  const { isDark } = useTheme()
  return (
    <div>
      <label className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
        {label}
      </label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows || 3}
          className={cn('w-full px-4 py-3 rounded-xl text-sm font-body outline-none border-2 resize-none transition-colors',
            isDark ? 'bg-surface-2 border-border-strong text-white placeholder:text-ink-muted focus:border-brand'
                   : 'bg-[#FFFFFF] border-border text-ink placeholder:text-ink-subtle focus:border-brand')}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn('w-full px-4 py-3 rounded-xl text-sm font-body outline-none border-2 transition-colors',
            isDark ? 'bg-surface-2 border-border-strong text-white placeholder:text-ink-muted focus:border-brand'
                   : 'bg-[#FFFFFF] border-border text-ink placeholder:text-ink-subtle focus:border-brand')}
        />
      )}
    </div>
  )
}

export function AdminClub() {
  const { isDark } = useTheme()
  const { toast } = useToast()
  const { user } = useAuth()
  const adminClub = getClub(user?.managedClubId ?? '') ?? undefined
  const [mode, setMode] = useState<'preview' | 'edit'>('preview')
  const logoRef = useRef<HTMLInputElement>(null)
  const coverRef = useRef<HTMLInputElement>(null)

  // The forms start from the club's saved details every time. Keeping drafts in
  // the browser showed one club's details to the next admin who signed in.
  const toForm = (): ClubProfileEdit & { socialLinks: SocialLinks } => ({
    name: adminClub?.name ?? '',
    category: adminClub?.category ?? 'Technology',
    description: adminClub?.description ?? '',
    mission: adminClub?.mission ?? '',
    contactEmail: adminClub?.contactEmail ?? '',
    logo: adminClub?.logo ?? '',
    coverImage: adminClub?.coverImage ?? '',
    isRecruiting: adminClub?.isRecruiting ?? false,
    tags: adminClub?.tags ?? [],
    socialLinks: adminClub?.socialLinks ?? {},
  })
  const [loaded, setLoaded] = useState(toForm)
  const [profile, setProfile] = useState<ClubProfileEdit>(loaded)
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(loaded.socialLinks)
  const [newTag, setNewTag] = useState('')

  // Pictures still on their way up; Save waits for them
  const [uploading, setUploading] = useState(0)

  const handleImageFile = async (input: HTMLInputElement, target: 'logo' | 'coverImage') => {
    const file = input.files?.[0]
    input.value = '' // so the same file can be picked again
    if (!file || !adminClub) return
    setUploading((n) => n + 1)
    try {
      const url = target === 'logo'
        ? await uploadPicture(`club-logo/${adminClub.id}`, file, PICTURE_SIZE.logo)
        : await uploadPicture(`club-cover/${adminClub.id}`, file, PICTURE_SIZE.cover)
      setProfile((p) => ({ ...p, [target]: url }))
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Couldn’t upload that picture.', 'error')
    } finally {
      setUploading((n) => n - 1)
    }
  }

  const update = <K extends keyof ClubProfileEdit>(key: K, value: ClubProfileEdit[K]) => {
    setProfile((p) => ({ ...p, [key]: value }))
  }

  const addTag = () => {
    const t = newTag.trim()
    if (!t) return
    if (profile.tags.includes(t)) { toast('Tag already added', 'error'); return }
    setProfile((p) => ({ ...p, tags: [...p.tags, t] }))
    setNewTag('')
  }

  const removeTag = (t: string) => {
    setProfile((p) => ({ ...p, tags: p.tags.filter((x) => x !== t) }))
  }

  const saveAll = () => {
    if (adminClub) {
      // Send only what was changed here, so a screen opened a while ago doesn't
      // undo another admin's newer edits to other fields
      const next = { ...profile, socialLinks }
      const changes = Object.fromEntries(
        Object.entries(next).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(loaded[key as keyof typeof next]))
      ) as Partial<typeof next>
      if (Object.keys(changes).length) updateClub(adminClub.id, changes)
      setLoaded(next)
    }
    toast('Club profile saved!', 'success')
    setMode('preview')
  }

  const socialConfig = [
    { key: 'instagram' as const, label: 'Instagram', icon: InstagramIcon, bg: 'bg-gradient-to-br from-purple-500 to-pink-500' },
    { key: 'facebook' as const, label: 'Facebook', icon: FacebookIcon, bg: 'bg-blue-600' },
    { key: 'linkedin' as const, label: 'LinkedIn', icon: LinkedinIcon, bg: 'bg-blue-700' },
    { key: 'tiktok' as const, label: 'TikTok', icon: TikTokIcon, bg: 'bg-black' },
  ]

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-24" style={{ background: 'var(--background)' }}>
      <div className={cn('pt-12 pb-4 px-5', isDark ? 'bg-background' : 'bg-background')}>
        <div className="flex items-center justify-between">
          <h1 className={cn('text-2xl font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>Club Profile</h1>
          <button
            onClick={() => setMode(mode === 'preview' ? 'edit' : 'preview')}
            className={cn('flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold font-body border-2 transition-all',
              mode === 'preview' ? 'border-brand text-brand-text' : 'bg-brand text-white border-brand')}
          >
            {mode === 'preview' ? <><Edit3 size={12} /> Edit</> : <><Eye size={12} /> Preview</>}
          </button>
        </div>
        <p className={cn('text-xs mt-1 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
          {mode === 'preview' ? 'Student view of your club card' : 'Editing club information'}
        </p>
      </div>

      {mode === 'preview' ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* Cover */}
          <div className="relative h-56 overflow-hidden" style={{ background: adminClub ? clubGradient(adminClub) : undefined }}>
            {profile.coverImage && <img src={profile.coverImage} alt={profile.name} className="w-full h-full object-cover" />}
            {profile.coverImage && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />}
            <div className="absolute bottom-4 left-5 flex items-end gap-3">
              <img src={profile.logo} alt={profile.name} className="w-16 h-16 rounded-2xl border-2 border-white object-cover shadow-lg" />
              <div>
                <h2 className="text-white text-xl font-black font-display tracking-wide">{profile.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge label={profile.category} variant="category" category={profile.category} />
                  {profile.isRecruiting && <StatusBadge label="Recruiting now" variant="recruiting" />}
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className={cn('px-5 py-4 flex gap-4 border-b', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
            {[
              { label: 'Members', value: adminClub?.memberCount ?? 0 },
              { label: 'Events', value: adminClub?.events.length ?? 0 },
              { label: 'Founded', value: adminClub?.founded ?? '—' },
            ].map(({ label, value }) => (
              <div key={label} className="text-center flex-1">
                <p className={cn('text-lg font-black font-display', isDark ? 'text-white' : 'text-ink')}>{value}</p>
                <p className={cn('text-[10px] font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{label}</p>
              </div>
            ))}
          </div>

          {/* Social row */}
          <div className={cn('px-5 py-3 flex items-center gap-3 border-b', isDark ? 'bg-surface border-surface-2' : 'bg-[#FFFFFF] border-border')}>
            {socialConfig.map(({ key, label, icon: Icon, bg }) => {
              const url = socialLinks[key]
              if (!url) return null
              return (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={cn('w-9 h-9 rounded-xl flex items-center justify-center hover:scale-110 transition-transform', bg)}
                >
                  <Icon size={16} className="text-white" />
                </a>
              )
            })}
            {socialLinks.website && (
              <a
                href={socialLinks.website}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Website"
                className={cn('w-9 h-9 rounded-xl flex items-center justify-center hover:scale-110 transition-transform', isDark ? 'bg-surface-2' : 'bg-surface-2')}
              >
                <Globe size={16} className={isDark ? 'text-ink-muted' : 'text-ink-muted'} />
              </a>
            )}
            <div className="flex-1" />
            {profile.isRecruiting && <span className="px-4 py-2 rounded-xl bg-brand text-white text-xs font-bold font-body">Apply Now</span>}
          </div>

          {/* About preview */}
          <div className="px-5 pt-5">
            <h3 className={cn('text-xs font-bold uppercase tracking-wider mb-2 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>About</h3>
            <p className={cn('text-sm leading-relaxed font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>{profile.description}</p>

            <h3 className={cn('text-xs font-bold uppercase tracking-wider mt-5 mb-2 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Mission</h3>
            <p className={cn('text-sm leading-relaxed font-body', isDark ? 'text-ink-muted' : 'text-ink-muted')}>{profile.mission}</p>

            <h3 className={cn('text-xs font-bold uppercase tracking-wider mt-5 mb-2 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Tags</h3>
            <div className="flex flex-wrap gap-2">
              {profile.tags.map((t) => (
                <span key={t} className="px-3 py-1 rounded-full bg-brand-tint text-ink text-xs font-semibold font-body">
                  {t}
                </span>
              ))}
            </div>

            <h3 className={cn('text-xs font-bold uppercase tracking-wider mt-5 mb-3 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Committees</h3>
            {(adminClub?.committees ?? []).map((cm) => (
              <div key={cm.id} className={cn('flex items-center justify-between py-3 border-b', isDark ? 'border-border' : 'border-border')}>
                <div>
                  <p className={cn('text-sm font-semibold font-body', isDark ? 'text-white' : 'text-ink')}>{cm.name}</p>
                  <p className={cn('text-xs font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{cm.description}</p>
                </div>
                {cm.spotsAvailable > 0 && <span className="text-xs font-bold font-body text-brand-text">{cm.spotsAvailable} spots</span>}
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 pt-2 space-y-5">
          {/* Images */}
          <div className={cn('rounded-2xl p-4', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
            <h3 className={cn('text-sm font-black font-display tracking-wide mb-3', isDark ? 'text-white' : 'text-ink')}>Images</h3>

            <div className="flex items-center gap-3 mb-3">
              <button onClick={() => logoRef.current?.click()} className="relative group flex-shrink-0">
                <img src={profile.logo} alt="logo" className="w-16 h-16 rounded-2xl object-cover" />
                <div className="absolute inset-0 rounded-2xl bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera size={18} className="text-white" />
                </div>
              </button>
              <div>
                <p className={cn('text-xs font-bold font-body', isDark ? 'text-white' : 'text-ink')}>Logo</p>
                <p className={cn('text-[10px] font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Tap to change</p>
              </div>
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageFile(e.target, 'logo')} />
            </div>

            <div>
              <button onClick={() => coverRef.current?.click()} className="relative w-full h-32 rounded-2xl overflow-hidden group">
                {profile.coverImage && <img src={profile.coverImage} alt="cover" className="w-full h-full object-cover" />}
                {/* Always shown while there is no cover: phones have no hover */}
                <div className={cn('absolute inset-0 bg-black/30 flex items-center justify-center group-hover:opacity-100 transition-opacity', profile.coverImage && 'opacity-0')}>
                  <div className="flex items-center gap-2 text-white text-sm font-bold font-body">
                    <Camera size={16} /> {profile.coverImage ? 'Change cover' : 'Add a cover picture'}
                  </div>
                </div>
              </button>
              <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageFile(e.target, 'coverImage')} />
            </div>
          </div>

          {/* Basic info */}
          <div className={cn('rounded-2xl p-4 space-y-3', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
            <h3 className={cn('text-sm font-black font-display tracking-wide mb-1', isDark ? 'text-white' : 'text-ink')}>Basics</h3>
            <Field label="Club name" value={profile.name} onChange={(v) => update('name', v)} placeholder="GUC Media Club" />

            <div>
              <label className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => update('category', c)}
                    className={cn('px-3 py-1.5 rounded-full text-xs font-semibold font-body',
                      profile.category === c ? 'bg-ink text-background' : isDark ? 'bg-surface-2 text-ink-muted' : 'bg-surface-2 text-ink-muted')}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <Field label="Contact email" value={profile.contactEmail} onChange={(v) => update('contactEmail', v)} placeholder="club@guc.edu.eg" />

            <div className="flex items-center justify-between pt-1">
              <div>
                <p className={cn('text-xs font-bold font-body', isDark ? 'text-white' : 'text-ink')}>Recruiting now</p>
                <p className={cn('text-[10px] font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Shows the "Recruiting" badge</p>
              </div>
              <button
                onClick={() => update('isRecruiting', !profile.isRecruiting)}
                className={cn('w-12 h-6 rounded-full transition-all relative', profile.isRecruiting ? 'bg-brand' : isDark ? 'bg-surface-2' : 'bg-border')}
              >
                <div className={cn('absolute top-1 w-4 h-4 rounded-full bg-[#FFFFFF] shadow-sm transition-all', profile.isRecruiting ? 'left-7' : 'left-1')} />
              </button>
            </div>
          </div>

          {/* About */}
          <div className={cn('rounded-2xl p-4 space-y-3', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
            <h3 className={cn('text-sm font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>About the club</h3>
            <Field label="Description" value={profile.description} onChange={(v) => update('description', v)} textarea rows={3} placeholder="Short blurb students see first" />
            <Field label="Mission" value={profile.mission} onChange={(v) => update('mission', v)} textarea rows={3} placeholder="What does the club exist to do?" />
          </div>

          {/* Tags */}
          <div className={cn('rounded-2xl p-4', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
            <h3 className={cn('text-sm font-black font-display tracking-wide mb-3', isDark ? 'text-white' : 'text-ink')}>Tags</h3>
            <div className="flex flex-wrap gap-2 mb-3">
              {profile.tags.map((t) => (
                <span key={t} className="flex items-center gap-1 px-3 py-1 rounded-full bg-brand-tint text-ink text-xs font-semibold font-body">
                  {t}
                  <button onClick={() => removeTag(t)} aria-label={`Remove ${t}`}>
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addTag() }}
                placeholder="New tag"
                className={cn('flex-1 px-3 py-2 rounded-xl text-sm font-body outline-none border', isDark ? 'bg-surface-2 border-border-strong text-white' : 'bg-[#FFFFFF] border-border text-ink')}
              />
              <button onClick={addTag} className="px-4 rounded-xl bg-brand text-white text-xs font-bold font-body flex items-center gap-1">
                <Plus size={12} /> Add
              </button>
            </div>
          </div>

          {/* Social links */}
          <div className={cn('rounded-2xl p-4 space-y-3', isDark ? 'bg-surface' : 'bg-[#FFFFFF] shadow-sm')}>
            <h3 className={cn('text-sm font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>Social links</h3>

            {socialConfig.map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex items-center gap-2">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', isDark ? 'bg-surface-2 text-ink-muted' : 'bg-surface-2 text-ink-muted')}>
                  <Icon size={16} />
                </div>
                <input
                  value={socialLinks[key] || ''}
                  onChange={(e) => setSocialLinks((s) => ({ ...s, [key]: e.target.value }))}
                  placeholder={`${label} URL`}
                  className={cn('flex-1 px-3 py-2.5 rounded-xl text-xs font-body outline-none border', isDark ? 'bg-surface-2 border-border-strong text-white' : 'bg-[#FFFFFF] border-border text-ink')}
                />
              </div>
            ))}

            <div className="flex items-center gap-2">
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', isDark ? 'bg-surface-2 text-ink-muted' : 'bg-surface-2 text-ink-muted')}>
                <Globe size={16} />
              </div>
              <input
                value={socialLinks.website || ''}
                onChange={(e) => setSocialLinks((s) => ({ ...s, website: e.target.value }))}
                placeholder="Website URL"
                className={cn('flex-1 px-3 py-2.5 rounded-xl text-xs font-body outline-none border', isDark ? 'bg-surface-2 border-border-strong text-white' : 'bg-[#FFFFFF] border-border text-ink')}
              />
            </div>
          </div>

          {/* Save */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={saveAll}
            disabled={uploading > 0}
            className="w-full py-4 rounded-2xl bg-brand text-white font-bold font-body text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-60"
          >
            <Save size={16} /> {uploading > 0 ? 'Uploading picture…' : 'Save Club Profile'}
          </motion.button>
        </motion.div>
      )}
    </div>
  )
}
