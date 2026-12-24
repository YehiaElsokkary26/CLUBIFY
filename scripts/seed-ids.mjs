import { createHash } from 'node:crypto'

// Stable IDs for seed rows: the MD5 of the app's text id, shaped as a v4 UUID,
// so re-running the seed scripts gives the same rows.
export function uuidFor(kind, id) {
  const h = createHash('md5').update(`${kind}:${id}`).digest('hex').split('')
  // Shape it as a version-4 UUID so strict validators accept it
  h[12] = '4'
  h[16] = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16)
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].map((p) => p.join('')).join('-')
}
