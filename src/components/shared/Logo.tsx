import { cn } from '../../lib/utils'

// The Clubify pin: a map pin with a C cut out of it and a lime "you are here" spot.
// Shapes come from the CLUBIFY design system's Logo component.
const PIN =
  'M50 88 C38 73 18 59 18 40 A32 32 0 0 1 82 40 C82 59 62 73 50 88 Z ' +
  'M63.258 26.742 A18.75 18.75 0 1 0 63.258 53.258 A4.75 4.75 0 0 0 56.541 46.541 ' +
  'A9.25 9.25 0 1 1 56.541 33.459 A4.75 4.75 0 0 0 63.258 26.742 Z ' +
  'M69.2 40 A4.6 4.6 0 1 0 60 40 A4.6 4.6 0 1 0 69.2 40 Z'

type Tone = 'brand' | 'ink' | 'white'

const TONES: Record<Tone, { pin: string; spot: string; word: string }> = {
  brand: { pin: 'var(--brand)', spot: 'var(--accent)', word: 'var(--ink)' },
  ink: { pin: 'var(--ink)', spot: 'var(--brand)', word: 'var(--ink)' },
  white: { pin: '#FFFFFF', spot: 'var(--accent)', word: '#FFFFFF' },
}

interface LogoProps {
  variant?: 'lockup' | 'mark'
  tone?: Tone
  /** Font size in px; the pin is drawn at about 1.15× this height. */
  size?: number
  className?: string
}

export function Logo({ variant = 'lockup', tone = 'brand', size = 32, className }: LogoProps) {
  const t = TONES[tone]
  return (
    <span
      role="img"
      aria-label="Clubify"
      className={cn('inline-flex items-center font-display font-extrabold leading-none', className)}
      style={{ fontSize: size, color: t.word, gap: '0.3em', letterSpacing: '-0.03em' }}
    >
      <svg viewBox="14 4 72 96" aria-hidden="true" focusable="false" style={{ height: '1.15em', width: 'auto', flex: 'none' }}>
        <ellipse cx={50} cy={95} rx={15} ry={4} fill={t.spot} />
        <path d={PIN} fill={t.pin} fillRule="evenodd" />
      </svg>
      {variant === 'lockup' && <span aria-hidden="true">CLUBIFY</span>}
    </span>
  )
}
