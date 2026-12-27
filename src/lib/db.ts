/**
 * Clubify data layer. Pages read from a localStorage cache synchronously.
 *
 * Offline (no VITE_API_URL): the cache is seeded from src/data and is the
 * only copy. With the API: the cache is filled from the server (see
 * replaceAll and AuthContext), and each change below is also sent to the
 * API through syncWrite.
 */

import type { Announcement, Club, ClubEvent, Notification, PostAttachment, Sport, UniversityEvent } from '../data/types'
import { clubs as SEED_CLUBS } from '../data/clubs'
import { announcementPool as SEED_POSTS } from '../data/announcements'
import { BACKEND_ENABLED, authedRequest, getToken, syncWrite, writesSettled } from './backend'

// ─── Extra types not in types.ts yet ──────────────────────────────────────────

export interface InterviewSlot {
  id: string
  clubId: string
  committeeId: string
  datetime: string      // ISO 8601
  isBooked: boolean
  bookedByStudentId?: string
}

export type ApplicationStatus = 'pending' | 'interview_scheduled' | 'accepted' | 'rejected'

export interface Application {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  clubId: string
  committeeId: string
  committeeName: string
  status: ApplicationStatus
  appliedAt: string
  slotId?: string
}

export interface AdminUser {
  email: string
  clubId: string
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

const K = {
  clubs:        'clubify_db_clubs',
  events:       'clubify_db_events',
  slots:        'clubify_db_slots',
  applications: 'clubify_db_applications',
  admins:       'clubify_db_admins',
  posts:        'clubify_db_posts',
  saves:        'clubify_db_saves',
  seeded:       'clubify_db_seeded_v10',
  notifications: 'clubify_db_notifications',
  campusEvents: 'clubify_db_campus_events',
  canEditEvents: 'clubify_db_can_edit_events',
  sports: 'clubify_db_followed_sports',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

/** A new record id. UUIDs, so the API can store records the app creates. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // crypto.randomUUID needs a secure origin; plain-http LAN testing falls back
  const b = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = b.map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// ─── Seed data ────────────────────────────────────────────────────────────────

const SEED_ADMINS: AdminUser[] = [
  { email: 'inspire.admin@guc.edu.eg',  clubId: 'guc-inspire'  },
  { email: 'mun.admin@guc.edu.eg',      clubId: 'guc-mun'      },
  { email: 'revive.admin@guc.edu.eg',   clubId: 'guc-revive'   },
  { email: 'ieee.admin@guc.edu.eg',     clubId: 'guc-ieee'     },
  { email: 'vgs.admin@guc.edu.eg',      clubId: 'guc-vgs'      },
  { email: 'athar.admin@guc.edu.eg',    clubId: 'guc-athar'    },
  { email: 'cura.admin@guc.edu.eg',     clubId: 'guc-cura'     },
  { email: 'ayb.admin@guc.edu.eg',      clubId: 'guc-ayb'      },
  { email: 'tedx.admin@guc.edu.eg',     clubId: 'guc-tedx'     },
  { email: 'insider.admin@guc.edu.eg',  clubId: 'guc-insider'  },
  { email: 'innovators.admin@guc.edu.eg', clubId: 'guc-innovators' },
  { email: 'sara.ahmed@guc.edu.eg',       clubId: 'guc-insider'  },
]

const SEED_EVENTS: ClubEvent[] = SEED_CLUBS.flatMap((c) => c.events)

// ─── Initialization ────────────────────────────────────────────────────────────

export function initDB(): void {
  if (localStorage.getItem(K.seeded)) return

  // Wipe data keys only — preserve session, onboarded, terms, and user-written keys
  // so a seed-version bump never silently logs the user out.
  const DATA_KEYS = [K.clubs, K.events, K.slots, K.applications, K.admins, K.posts, K.saves]
  DATA_KEYS.forEach((k) => localStorage.removeItem(k))

  write(K.clubs, SEED_CLUBS)
  write(K.events, SEED_EVENTS)
  write(K.slots, [] as InterviewSlot[])
  write(K.applications, [] as Application[])
  write(K.admins, SEED_ADMINS)
  write(K.posts, SEED_POSTS)
  write(K.saves, [] as string[])
  localStorage.setItem(K.seeded, '1')
}

/** Replaces the cached data with what the server sent (GET /api/bootstrap). */
export function replaceAll(data: {
  clubs: Club[]
  events: ClubEvent[]
  slots: InterviewSlot[]
  applications: Application[]
  posts?: unknown[]
  saves?: string[]
  universityEvents?: unknown[]
  canEditEvents?: boolean
  followedSports?: string[]
}): void {
  write(K.clubs, data.clubs)
  write(K.events, data.events)
  write(K.slots, data.slots)
  write(K.applications, data.applications)
  write(K.posts, (data.posts ?? []) as Announcement[])
  write(K.saves, data.saves ?? [])
  write(K.campusEvents, data.universityEvents ?? [])
  write(K.canEditEvents, data.canEditEvents === true)
  write(K.sports, data.followedSports ?? [])
  localStorage.setItem(K.seeded, '1')
}

/** Drops what belongs to the signed-in user (on sign-out, so the next one can't see it). */
export function clearPrivateData(): void {
  write(K.applications, [] as Application[])
  write(K.saves, [] as string[])
  localStorage.removeItem(K.notifications)
  localStorage.removeItem(K.campusEvents)
  localStorage.removeItem(K.canEditEvents)
  localStorage.removeItem(K.sports)
}

// ─── Clubs ────────────────────────────────────────────────────────────────────

// Club fields the API accepts from an admin
const CLUB_SYNC_FIELDS = [
  'name', 'category', 'logo', 'coverImage', 'description', 'mission', 'contactEmail',
  'socialLinks', 'tags', 'isRecruiting', 'recruitmentDeadline', 'spotsLeft',
  'spotlightContent', 'whoShouldJoin', 'founded',
] as const

export function getClubs(): Club[] {
  return read<Club[]>(K.clubs, SEED_CLUBS)
}

export function getClub(id: string): Club | undefined {
  const clubs = getClubs()
  return clubs.find((c) => c.id === id) ?? clubs.find((c) => `guc-${c.slug}` === id)
}

/**
 * The cached id for a club id. Built-in sample posts use the offline ids
 * ("guc-inspire"); with the API, clubs have database ids, so this maps one
 * to the other by slug.
 */
export function resolveClubId(id: string): string {
  return getClub(id)?.id ?? id
}

export function getClubBySlug(slug: string): Club | undefined {
  return getClubs().find((c) => c.slug === slug)
}

export function updateClub(id: string, updates: Partial<Club>): void {
  const clubs = getClubs()
  const idx = clubs.findIndex((c) => c.id === id)
  if (idx === -1) return
  clubs[idx] = { ...clubs[idx], ...updates }
  write(K.clubs, clubs)

  const body: Record<string, unknown> = {}
  for (const f of CLUB_SYNC_FIELDS) if (updates[f] !== undefined) body[f] = updates[f]
  if (Object.keys(body).length) syncWrite('PATCH', `/clubs/${id}`, body)
}

export function toggleRecruitment(clubId: string, open: boolean): void {
  updateClub(clubId, { isRecruiting: open })
}

// ─── Events ───────────────────────────────────────────────────────────────────

export function getEvents(clubId?: string): ClubEvent[] {
  const all = read<ClubEvent[]>(K.events, SEED_EVENTS)
  return clubId ? all.filter((e) => e.clubId === clubId) : all
}

function eventBody(e: Partial<ClubEvent>) {
  const { title, date, time, location, description, type, image } = e
  return Object.fromEntries(
    Object.entries({ title, date, time, location, description, type, image }).filter(([, v]) => v !== undefined)
  )
}

export function addEvent(event: ClubEvent): void {
  const events = read<ClubEvent[]>(K.events, [])
  write(K.events, [...events, event])
  syncWrite('POST', `/clubs/${event.clubId}/events`, { id: event.id, ...eventBody(event) })
}

export function removeEvent(eventId: string): void {
  const events = read<ClubEvent[]>(K.events, [])
  const event = events.find((e) => e.id === eventId)
  write(K.events, events.filter((e) => e.id !== eventId))
  if (event) syncWrite('DELETE', `/clubs/${event.clubId}/events/${eventId}`)
}

export function updateEvent(eventId: string, updates: Partial<ClubEvent>): void {
  const events = read<ClubEvent[]>(K.events, [])
  const idx = events.findIndex((e) => e.id === eventId)
  if (idx === -1) return
  events[idx] = { ...events[idx], ...updates }
  write(K.events, events)
  syncWrite('PATCH', `/clubs/${events[idx].clubId}/events/${eventId}`, eventBody(updates))
}

// ─── University events ───────────────────────────────────────────────────────
// Signed-in accounts only, so they exist only with a server.

export function getCampusEvents(): UniversityEvent[] {
  return read<UniversityEvent[]>(K.campusEvents, [])
}

export function canEditCampusEvents(): boolean {
  return read<boolean>(K.canEditEvents, false)
}

/** Adds an event, or changes the one with this id. Throws if the server refuses. */
export async function saveCampusEvent(event: Omit<UniversityEvent, 'id'>, id?: string): Promise<void> {
  const { event: saved } = await authedRequest<{ event: UniversityEvent }>(
    id ? `/events/${id}` : '/events',
    { method: id ? 'PATCH' : 'POST', body: event }
  )
  const others = getCampusEvents().filter((e) => e.id !== saved.id)
  write(K.campusEvents, [...others, saved].sort((a, b) => a.date.localeCompare(b.date)))
}

export async function deleteCampusEvent(id: string): Promise<void> {
  await authedRequest(`/events/${id}`, { method: 'DELETE' })
  write(K.campusEvents, getCampusEvents().filter((e) => e.id !== id))
}

// ─── Followed sports ─────────────────────────────────────────────────────────

export function getFollowedSports(): Sport[] {
  return read<Sport[]>(K.sports, [])
}

export async function setSportFollow(sport: Sport, on: boolean): Promise<void> {
  await authedRequest(`/sports/${sport}/follow`, { method: on ? 'POST' : 'DELETE' })
  const others = getFollowedSports().filter((s) => s !== sport)
  write(K.sports, on ? [...others, sport] : others)
}

// ─── Interview Slots ──────────────────────────────────────────────────────────

export function getSlots(clubId?: string): InterviewSlot[] {
  const all = read<InterviewSlot[]>(K.slots, [])
  return clubId ? all.filter((s) => s.clubId === clubId) : all
}

export function addSlot(slot: Omit<InterviewSlot, 'id' | 'isBooked'>): InterviewSlot {
  const slots = read<InterviewSlot[]>(K.slots, [])
  const newSlot: InterviewSlot = { ...slot, id: newId(), isBooked: false }
  write(K.slots, [...slots, newSlot])
  syncWrite('POST', `/clubs/${slot.clubId}/slots`, {
    id: newSlot.id,
    datetime: slot.datetime,
    ...(slot.committeeId ? { committeeId: slot.committeeId } : {}),
  })
  return newSlot
}

export function removeSlot(slotId: string): void {
  const slots = read<InterviewSlot[]>(K.slots, [])
  const slot = slots.find((s) => s.id === slotId)
  write(K.slots, slots.filter((s) => s.id !== slotId))
  if (slot) syncWrite('DELETE', `/clubs/${slot.clubId}/slots/${slotId}`)
}

export function bookSlot(slotId: string, studentId: string): boolean {
  const slots = read<InterviewSlot[]>(K.slots, [])
  const idx = slots.findIndex((s) => s.id === slotId)
  if (idx === -1 || slots[idx].isBooked) return false
  slots[idx] = { ...slots[idx], isBooked: true, bookedByStudentId: studentId }
  write(K.slots, slots)
  return true
}

// ─── Applications ─────────────────────────────────────────────────────────────

export function getApplications(clubId?: string): Application[] {
  const all = read<Application[]>(K.applications, [])
  return clubId ? all.filter((a) => a.clubId === clubId) : all
}

export function getStudentApplications(studentId: string): Application[] {
  return read<Application[]>(K.applications, []).filter((a) => a.studentId === studentId)
}

export function getApplication(studentId: string, clubId: string): Application | undefined {
  return read<Application[]>(K.applications, []).find(
    (a) => a.studentId === studentId && a.clubId === clubId
  )
}

export function submitApplication(app: Omit<Application, 'id' | 'appliedAt' | 'status'>): Application {
  const applications = read<Application[]>(K.applications, [])
  const existing = applications.find((a) => a.studentId === app.studentId && a.clubId === app.clubId)
  if (existing) throw new Error('ALREADY_APPLIED')

  const newApp: Application = {
    ...app,
    id: newId(),
    status: 'pending',
    appliedAt: new Date().toISOString(),
  }
  write(K.applications, [...applications, newApp])
  // No committee id when the club has no committees
  syncWrite('POST', `/applications/club/${app.clubId}`, { id: newApp.id, ...(app.committeeId ? { committeeId: app.committeeId } : {}) })
  return newApp
}

export function assignSlotToApplication(applicationId: string, slotId: string, studentId: string): void {
  const applications = read<Application[]>(K.applications, [])
  const idx = applications.findIndex((a) => a.id === applicationId)
  if (idx === -1) return

  const booked = bookSlot(slotId, studentId)
  if (!booked) throw new Error('SLOT_TAKEN')

  applications[idx] = { ...applications[idx], slotId, status: 'interview_scheduled' }
  write(K.applications, applications)
  syncWrite('POST', `/applications/${applicationId}/select-slot`, { slotId })
}

export function updateApplicationStatus(applicationId: string, status: ApplicationStatus): void {
  const applications = read<Application[]>(K.applications, [])
  const idx = applications.findIndex((a) => a.id === applicationId)
  if (idx === -1) return
  applications[idx] = { ...applications[idx], status }
  write(K.applications, applications)
  syncWrite('PATCH', `/applications/${applicationId}/status`, { status })
}

// ─── A student's updates from the server ─────────────────────────────────────

interface ServerNotification {
  id: string
  type: string
  title: string
  body: string | null
  created_at: string
  club_id: string | null
  club_name: string | null
}

/** The signed-in student's notifications, as last fetched from the server. */
export function getServerNotifications(userId: string): Notification[] {
  const cache = read<{ userId: string; items: Notification[] } | null>(K.notifications, null)
  return cache?.userId === userId ? cache.items : []
}

/**
 * Fetches the student's applications and notifications, so a decision shows
 * up without signing in again. Offline, or if the server can't be reached,
 * the cache is left as it is.
 */
export async function refreshStudentUpdates(userId: string): Promise<void> {
  if (!BACKEND_ENABLED || !getToken()) return
  const settled = writesSettled()
  await settled
  try {
    const [mine, inbox] = await Promise.all([
      authedRequest<{ applications: Application[] }>('/applications/my'),
      authedRequest<{ notifications: ServerNotification[] }>('/notifications'),
    ])
    // Signed out, or changed something, while waiting: this answer is stale
    if (!getToken() || writesSettled() !== settled) return
    write(K.applications, mine.applications)
    write(K.notifications, {
      userId,
      items: inbox.notifications.map((n): Notification => ({
        id: n.id,
        type: n.type === 'application_update' ? 'application' : n.type === 'event' ? 'event' : 'announcement',
        title: n.title,
        body: n.body ?? '',
        timestamp: n.created_at,
        isRead: false,
        clubId: n.club_id ?? undefined,
        clubName: n.club_name ?? undefined,
      })),
    })
  } catch (err) {
    console.error('[sync] could not load your updates:', err)
  }
}

// ─── Admin Users ──────────────────────────────────────────────────────────────

export function getAdminClubId(email: string): string | undefined {
  const admins = read<AdminUser[]>(K.admins, SEED_ADMINS)
  return admins.find((a) => a.email.toLowerCase() === email.toLowerCase())?.clubId
}

export function setAdminClub(email: string, clubId: string): void {
  const admins = read<AdminUser[]>(K.admins, SEED_ADMINS)
  const idx = admins.findIndex((a) => a.email.toLowerCase() === email.toLowerCase())
  if (idx === -1) {
    write(K.admins, [...admins, { email, clubId }])
  } else {
    admins[idx] = { email, clubId }
    write(K.admins, admins)
  }
}

// ─── Club posts (Discover feed and the admin Feed Manager) ───────────────────

export function getPosts(clubId?: string): Announcement[] {
  const all = read<Announcement[]>(K.posts, SEED_POSTS)
  if (!clubId) return all
  const id = resolveClubId(clubId)
  return all.filter((p) => resolveClubId(p.clubId) === id)
}

function postBody(p: Partial<Announcement>) {
  const { title, body, imageUrl, targetAudience } = p
  return Object.fromEntries(
    Object.entries({ title, body, imageUrl, targetAudience }).filter(([, v]) => v !== undefined)
  )
}

export function addPost(post: Announcement): void {
  write(K.posts, [post, ...read<Announcement[]>(K.posts, SEED_POSTS)])
  syncWrite('POST', `/clubs/${post.clubId}/posts`, { id: post.id, ...postBody(post) })
}

export function updatePost(postId: string, updates: Partial<Announcement>): void {
  const posts = read<Announcement[]>(K.posts, SEED_POSTS)
  const idx = posts.findIndex((p) => p.id === postId)
  if (idx === -1) return
  posts[idx] = { ...posts[idx], ...updates }
  write(K.posts, posts)
  syncWrite('PATCH', `/clubs/${posts[idx].clubId}/posts/${postId}`, postBody(updates))
}

/** Records a post's files in the cache; the server already has them. */
export function setPostFiles(postId: string, attachments: PostAttachment[]): void {
  write(K.posts, read<Announcement[]>(K.posts, SEED_POSTS).map((p) =>
    p.id === postId ? { ...p, attachments: attachments.length ? attachments : undefined } : p
  ))
}

export function removePost(postId: string): void {
  const posts = read<Announcement[]>(K.posts, SEED_POSTS)
  const post = posts.find((p) => p.id === postId)
  write(K.posts, posts.filter((p) => p.id !== postId))
  if (post) syncWrite('DELETE', `/clubs/${post.clubId}/posts/${postId}`)
}

// ─── Saved cards ("event:<id>" / "post:<id>") ────────────────────────────────

export type SaveKind = 'event' | 'post'

export function getSaves(): string[] {
  return read<string[]>(K.saves, [])
}

export function isSaved(kind: SaveKind, id: string): boolean {
  return getSaves().includes(`${kind}:${id}`)
}

/** Saves or unsaves a card; returns the new state. */
export function toggleSave(kind: SaveKind, id: string): boolean {
  const key = `${kind}:${id}`
  const saves = getSaves()
  const saved = !saves.includes(key)
  write(K.saves, saved ? [...saves, key] : saves.filter((k) => k !== key))
  syncWrite(saved ? 'POST' : 'DELETE', `/feed/saves/${kind}/${id}`)
  return saved
}
