import type { DiscoverItem } from '../../lib/discover'

export function categoryEmoji(category: string): string {
  const map: Record<string, string> = {
    Technology: '💻', Sports: '⚽', Academic: '📚', Community: '🤝',
    Media: '📸', Arts: '🎨', Business: '💼',
  }
  return map[category] ?? '🎓'
}

/** "TODAY", "TOMORROW", "SAT 26 DEC" */
export function dayLabel(date: string, daysAway?: number): string {
  if (daysAway === 0) return 'Today'
  if (daysAway === 1) return 'Tomorrow'
  const d = new Date(`${date.slice(0, 10)}T12:00:00`)
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function closesLabel(daysAway?: number): string {
  if (daysAway === undefined) return 'Open now'
  if (daysAway === 0) return 'Closes today'
  if (daysAway === 1) return 'Closes tomorrow'
  return `Closes in ${daysAway} days`
}

// Stable per-card shape, so the grid looks hand-laid rather than uniform
const RATIOS = ['4 / 5', '1 / 1', '3 / 4', '4 / 5', '5 / 6']
export function cardRatio(item: DiscoverItem): string {
  if (item.kind === 'event') return '3 / 4'
  if (item.kind === 'club') return '1 / 1'
  let h = 0
  for (const ch of item.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return RATIOS[h % RATIOS.length]
}

/** Rough height in "units" (per column width) for balancing the two columns. */
export function cardWeight(item: DiscoverItem): number {
  if (item.kind === 'recruiting') return 0.9
  const [w, h] = cardRatio(item).split('/').map((n) => Number(n.trim()))
  return h / w + 0.45
}
