import { useEffect, useState } from 'react'
import { Download, FileImage, FileText } from 'lucide-react'
import type { Announcement } from '../../data/types'
import { BACKEND_ENABLED } from '../../lib/backend'
import { fetchPostFiles } from '../../lib/postFiles'
import { cn } from '../../lib/utils'

const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** The files attached to a post, each a link that downloads it. */
export function PostFiles({ post, className }: { post: Announcement; className?: string }) {
  const files = post.attachments ?? []
  // With the API the links are fetched when shown; offline the file is in the post
  const [links, setLinks] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState(false)
  const ids = files.map((f) => f.id).join()

  useEffect(() => {
    if (!BACKEND_ENABLED || !ids) return
    let current = true
    fetchPostFiles(post.clubId, post.id)
      .then((found) => {
        if (!current) return
        setLinks(Object.fromEntries(found.map((f) => [f.id, f.url])))
        setFailed(false)
      })
      .catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [post.clubId, post.id, ids])

  if (!files.length) return null
  return (
    <div className={cn('space-y-2', className)}>
      {files.map((f) => {
        const href = f.dataUrl ?? links[f.id]
        return (
          <a
            key={f.id}
            href={href}
            download={f.name}
            target="_blank"
            rel="noreferrer"
            aria-disabled={!href}
            className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-2', !href && 'opacity-60')}
          >
            {f.type === 'pdf' ? <FileText size={16} className="text-brand-text flex-shrink-0" /> : <FileImage size={16} className="text-brand-text flex-shrink-0" />}
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-semibold font-body text-ink truncate">{f.name}</span>
              <span className="block text-[10px] font-body text-ink-muted">{sizeLabel(f.size)} · {f.type === 'pdf' ? 'PDF' : 'Picture'}</span>
            </span>
            <Download size={14} className="text-ink-muted flex-shrink-0" />
          </a>
        )
      })}
      {failed && <p className="text-xs font-body text-danger">Couldn’t open the files. Check your connection and reopen the post.</p>}
    </div>
  )
}
