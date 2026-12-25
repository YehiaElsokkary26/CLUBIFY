import { useState } from 'react'
import { cn } from '../../lib/utils'

/** The club's logo on white, or `fallback` when it has none or it fails to load. */
export function ClubLogo({ src, alt, fallback, className }: {
  src?: string
  alt: string
  fallback: React.ReactNode
  className?: string
}) {
  const [failed, setFailed] = useState<string>()
  if (!src || failed === src) return <>{fallback}</>
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(src)}
      className={cn('object-contain bg-[#FFFFFF]', className)}
    />
  )
}
