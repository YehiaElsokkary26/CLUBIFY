import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2, Edit2, X, Check, Image as ImageIcon, Paperclip, FileText, FileImage } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../components/shared/Toast'
import { pushNotification } from '../../hooks/useNotifications'
import { BACKEND_ENABLED } from '../../lib/backend'
import { savePostFiles } from '../../lib/postFiles'
import { PICTURE_SIZE, preparePicture, sendPicture, type PickedPicture } from '../../lib/pictures'
import { cn } from '../../lib/utils'
import { addPost, getClub, getPosts, newId, removePost, updatePost } from '../../lib/db'
import { DiscoverCard } from '../../components/discover/DiscoverCard'
import { PostFiles } from '../../components/shared/PostFiles'
import type { Announcement, PostAttachment } from '../../data/types'

const ALLOWED_EXT = ['pdf', 'png', 'jpg', 'jpeg']
const MAX_FILE_MB = 8
const MAX_FILES = 5

export function AdminFeed() {
  const { user } = useAuth()
  const { isDark } = useTheme()
  const { toast } = useToast()
  const navigate = useNavigate()
  // Each admin only sees and manages their own club's posts
  const club = getClub(user?.managedClubId ?? '')
  const clubId = club?.id ?? ''
  const [clubPosts, setClubPosts] = useState<Announcement[]>(() => (clubId ? getPosts(clubId) : []))
  const refresh = () => setClubPosts(clubId ? getPosts(clubId) : [])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  // The post's photo: the link it already has, or one just picked and not yet sent
  const [imageUrl, setImageUrl] = useState('')
  const [photo, setPhoto] = useState<PickedPicture | null>(null)
  const [preparing, setPreparing] = useState(false)
  const photoRef = useRef<HTMLInputElement>(null)
  const latestPick = useRef(0)
  const shownPhoto = photo?.preview || imageUrl
  const [audience, setAudience] = useState<'All' | 'Members'>('All')
  const [attachments, setAttachments] = useState<PostAttachment[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  // With the API: files picked in the form and not yet sent, by attachment id
  const picked = useRef(new Map<string, File>())
  const [saving, setSaving] = useState(false)

  // Also forgets a photo that is still being prepared
  const clearPickedPhoto = () => {
    latestPick.current += 1
    setPhoto(null); setPreparing(false)
  }

  const handlePhoto = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const pick = ++latestPick.current
    setPreparing(true)
    try {
      const picked = await preparePicture(file, PICTURE_SIZE.cover)
      if (pick === latestPick.current) setPhoto(picked)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Couldn’t read that picture.', 'error')
    }
    if (pick === latestPick.current) setPreparing(false)
  }

  const resetForm = () => {
    clearPickedPhoto()
    setTitle(''); setBody(''); setImageUrl(''); setAudience('All')
    setAttachments([]); setEditId(null); setShowForm(false)
    picked.current.clear()
  }

  const handleFiles = (files: FileList | null) => {
    if (!files) return
    let room = MAX_FILES - attachments.length
    Array.from(files).forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || ''
      if (!ALLOWED_EXT.includes(ext)) {
        toast(`"${file.name}" rejected. Only PDF, PNG, JPG, JPEG allowed.`, 'error')
        return
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        toast(`"${file.name}" is over ${MAX_FILE_MB}MB`, 'error')
        return
      }
      if (room <= 0) {
        toast(`A post can have ${MAX_FILES} files at most`, 'error')
        return
      }
      room -= 1
      const att: PostAttachment = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        type: ext === 'pdf' ? 'pdf' : 'image',
        mimeType: file.type,
        size: file.size,
      }
      if (BACKEND_ENABLED) {
        // Sent to the server when the post is saved
        picked.current.set(att.id, file)
        setAttachments((prev) => [...prev, att])
        return
      }
      const reader = new FileReader()
      reader.onload = () => setAttachments((prev) => [...prev, { ...att, dataUrl: reader.result as string }])
      reader.readAsDataURL(file)
    })
    if (fileRef.current) fileRef.current.value = ''
  }

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const handleSubmit = async () => {
    if (!title.trim()) { toast('Heading is required', 'error'); return }
    if (!body.trim()) { toast('Description is required', 'error'); return }
    if (!editId && !clubId) { toast('Your account is not linked to a club', 'error'); return }

    // With the API files are sent after the post, so for now it lists only
    // those it already had
    const before = clubPosts.find((p) => p.id === editId)?.attachments ?? []
    const kept = before.filter((a) => attachments.some((b) => b.id === a.id))
    const added = attachments.flatMap((a) => picked.current.get(a.id) ?? [])
    const removed = before.filter((a) => !kept.includes(a)).map((a) => a.id)
    const listed = BACKEND_ENABLED ? kept : attachments
    const files = listed.length ? listed : undefined
    const postId = editId ?? newId()

    let cover = imageUrl
    if (photo) {
      setSaving(true)
      try {
        cover = await sendPicture(`post-cover/${clubId}`, photo)
      } catch (err) {
        // Nothing is saved yet, so the form stays open to try again
        setSaving(false)
        toast(`Couldn’t upload the photo: ${err instanceof Error ? err.message : 'please try again'}`, 'error')
        return
      }
    }

    if (editId) {
      updatePost(editId, {
        title, body,
        imageUrl: cover,
        attachments: files,
        targetAudience: audience,
      })
    } else {
      const newPost: Announcement = {
        id: postId,
        title, body,
        imageUrl: cover || undefined,
        attachments: files,
        targetAudience: audience,
        clubId,
        createdAt: new Date().toISOString(),
        author: user?.name || 'Admin',
      }
      addPost(newPost)
      // With the API the server alerts the club's students. A copy kept here would
      // sit in this browser for whoever signs in next, so it's only for offline.
      if (!BACKEND_ENABLED) {
        pushNotification({ type: 'announcement', title: newPost.title, body: newPost.body, timestamp: newPost.createdAt })
      }
    }

    let problem: string | null = null
    if (BACKEND_ENABLED && (added.length || removed.length)) {
      setSaving(true)
      problem = await savePostFiles(clubId, postId, added, removed)
    }
    setSaving(false)
    if (problem) toast(problem, 'error')
    else toast(editId ? 'Post updated!' : 'Post published!', 'success')
    refresh()
    resetForm()
  }

  const handleEdit = (post: Announcement) => {
    clearPickedPhoto()
    setTitle(post.title); setBody(post.body)
    setImageUrl(post.imageUrl || '')
    setAudience(post.targetAudience)
    setAttachments(post.attachments || [])
    setEditId(post.id); setShowForm(true)
  }

  const handleDelete = (id: string) => {
    removePost(id)
    refresh()
    toast('Post deleted', 'info')
  }

  const sizeKb = (b: number) => (b / 1024).toFixed(0)

  return (
    <div className="phone-scroll h-[var(--screen-h)] pb-24" style={{ background: 'var(--background)' }}>
      <div className={cn('sticky top-0 z-20 pt-12 pb-3 px-5', isDark ? 'bg-background' : 'bg-background')}>
        <div className="flex items-center justify-between mb-1">
          <h1 className={cn('text-2xl font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>Feed Manager</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/admin/profile')}
              className="w-10 h-10 rounded-full overflow-hidden border-2 border-brand/30 shadow-sm"
              aria-label="My profile"
            >
              <img src={user?.avatar} alt={user?.name} className="w-full h-full object-cover" />
            </button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowForm(true)}
              className="w-10 h-10 rounded-full bg-brand flex items-center justify-center shadow-lg"
              aria-label="New post"
            >
              <Plus size={20} className="text-white" />
            </motion.button>
          </div>
        </div>
        <p className={cn('text-xs font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
          {clubPosts.length} post{clubPosts.length !== 1 ? 's' : ''} published
        </p>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn('mx-5 mb-4 rounded-2xl p-5 shadow-md', isDark ? 'bg-surface' : 'bg-[#FFFFFF]')}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={cn('text-base font-black font-display tracking-wide', isDark ? 'text-white' : 'text-ink')}>
                {editId ? 'Edit Post' : 'New Post'}
              </h3>
              <button onClick={resetForm} disabled={saving} aria-label="Close" className={cn('w-8 h-8 rounded-full flex items-center justify-center', isDark ? 'bg-surface-2' : 'bg-surface-2')}>
                <X size={14} className={isDark ? 'text-ink-muted' : 'text-ink-muted'} />
              </button>
            </div>

            <div className="space-y-4">
              {/* HEADING */}
              <div>
                <label className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                  Post heading
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Catchy title for your post"
                  maxLength={120}
                  className={cn(
                    'w-full px-4 py-3 rounded-xl text-base font-bold font-body outline-none border-2 transition-colors',
                    isDark
                      ? 'bg-surface-2 border-border-strong text-white placeholder:text-ink-muted focus:border-brand'
                      : 'bg-[#FFFFFF] border-border text-ink placeholder:text-ink-subtle focus:border-brand'
                  )}
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                  Post description
                </label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Describe what's happening — details, dates, context..."
                  rows={5}
                  className={cn(
                    'w-full px-4 py-3 rounded-xl text-sm font-body outline-none border-2 resize-none transition-colors',
                    isDark
                      ? 'bg-surface-2 border-border-strong text-white placeholder:text-ink-muted focus:border-brand'
                      : 'bg-[#FFFFFF] border-border text-ink placeholder:text-ink-subtle focus:border-brand'
                  )}
                />
              </div>

              {/* COVER PHOTO (optional) */}
              <div>
                <label className={cn('type-label mb-1.5 flex items-center gap-1.5', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                  <ImageIcon size={11} /> Cover photo <span className="font-normal lowercase">(optional)</span>
                </label>
                <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={(e) => handlePhoto(e.target)} />
                {shownPhoto && <img src={shownPhoto} alt="Cover" className="w-full h-36 object-cover rounded-xl mb-2" />}
                <div className="flex gap-2">
                  <button
                    onClick={() => photoRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-border-strong text-ink-muted text-sm font-semibold font-body"
                  >
                    <ImageIcon size={14} />
                    {preparing ? 'Preparing…' : shownPhoto ? 'Change photo' : 'Choose a photo'}
                  </button>
                  {shownPhoto && (
                    <button
                      onClick={() => { clearPickedPhoto(); setImageUrl('') }}
                      className="px-4 rounded-xl bg-red-100 text-red-600 text-sm font-semibold font-body"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* ATTACHMENTS */}
              <div>
                <label className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                  Attachments <span className="font-normal lowercase">(pdf, png, jpg, jpeg · max {MAX_FILE_MB}MB each)</span>
                </label>
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(e) => handleFiles(e.target.files)}
                  className="hidden"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className={cn(
                    'w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed text-sm font-semibold font-body',
                    isDark ? 'border-border-strong text-ink-muted' : 'border-border-strong text-ink-muted'
                  )}
                >
                  <Paperclip size={14} />
                  Upload from device
                </button>

                {attachments.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {attachments.map((a) => (
                      <div
                        key={a.id}
                        className={cn('flex items-center gap-3 px-3 py-2 rounded-xl', isDark ? 'bg-surface-2' : 'bg-[#FFFFFF]')}
                      >
                        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', a.type === 'pdf' ? 'bg-red-100' : 'bg-blue-100')}>
                          {a.type === 'pdf' ? <FileText size={16} className="text-red-600" /> : <FileImage size={16} className="text-blue-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-xs font-semibold font-body truncate', isDark ? 'text-white' : 'text-ink')}>{a.name}</p>
                          <p className={cn('text-[10px] font-body', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>{sizeKb(a.size)} KB · {a.type.toUpperCase()}</p>
                        </div>
                        <button
                          onClick={() => removeAttachment(a.id)}
                          className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center"
                          aria-label="Remove attachment"
                        >
                          <X size={13} className="text-red-600" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* AUDIENCE */}
              <div>
                <label className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>
                  Audience
                </label>
                <div className="flex gap-2">
                  {(['All', 'Members'] as const).map((a) => (
                    <button
                      key={a}
                      onClick={() => setAudience(a)}
                      className={cn(
                        'flex-1 py-2.5 rounded-xl text-xs font-bold font-body',
                        audience === a ? 'bg-ink text-background' : isDark ? 'bg-surface-2 text-ink-subtle' : 'bg-surface-2 text-ink-muted'
                      )}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              {/* How the post will look on students' Discover feed */}
              {club && (title.trim() || shownPhoto) && (
                <div>
                  <p className={cn('type-label mb-1.5 block', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>Preview on Discover</p>
                  <div className="w-1/2">
                    <DiscoverCard
                      index={0}
                      saved={false}
                      joined={false}
                      onOpen={() => {}}
                      item={{
                        kind: 'post', id: editId ?? 'preview', club, score: 0,
                        post: { id: 'preview', title: title || 'Your heading', body, imageUrl: shownPhoto || undefined, targetAudience: audience, clubId, createdAt: new Date().toISOString(), author: user?.name || '' },
                      }}
                    />
                  </div>
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleSubmit}
                disabled={saving || preparing}
                className="w-full py-3.5 rounded-2xl bg-brand text-white font-bold font-body text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Check size={16} />
                {saving ? 'Uploading…' : editId ? 'Update Post' : 'Publish Post'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Posts list */}
      <div className="px-5 space-y-3">
        {clubPosts.map((post) => (
          <motion.div
            key={post.id}
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={cn('rounded-2xl p-4 shadow-sm', isDark ? 'bg-surface' : 'bg-[#FFFFFF]')}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className={cn('text-sm font-bold font-body flex-1', isDark ? 'text-white' : 'text-ink')}>{post.title}</h4>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => handleEdit(post)} className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center" aria-label="Edit">
                  <Edit2 size={13} className="text-blue-600" />
                </button>
                <button onClick={() => handleDelete(post.id)} className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center" aria-label="Delete">
                  <Trash2 size={13} className="text-red-600" />
                </button>
              </div>
            </div>
            <p className={cn('text-xs leading-relaxed mb-2 font-body', isDark ? 'text-ink-subtle' : 'text-ink-muted')}>{post.body}</p>
            {post.imageUrl && <img src={post.imageUrl} alt="post" className="w-full h-32 object-cover rounded-xl mb-2" loading="lazy" />}
            <PostFiles post={post} className="mb-2" />
            <div className="flex items-center gap-2">
              <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold font-body', post.targetAudience === 'All' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700')}>
                {post.targetAudience}
              </span>
              <span className={cn('text-[10px] font-mono', isDark ? 'text-ink-muted' : 'text-ink-subtle')}>
                {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {post.author}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
