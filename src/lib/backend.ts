/**
 * Talks to the Clubify API when one is configured (VITE_API_URL).
 *
 * The app reads its data synchronously from the local cache in db.ts. With a
 * backend, that cache is filled from GET /api/bootstrap at start-up and after
 * sign-in, and every change is sent to the API in the background, in order.
 * Without VITE_API_URL nothing here runs and the app works offline as before.
 */
import { apiRequest, ApiError } from './api'

export const BACKEND_ENABLED = Boolean(import.meta.env.VITE_API_URL)

const SESSION_KEY = 'clubify_session'

export const SYNC_ERROR_EVENT = 'clubify:sync-error'
export const DATA_REFRESHED_EVENT = 'clubify:data-refreshed'

// ── Session token ────────────────────────────────────────────────────────────

export function getToken(): string | null {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')?.accessToken ?? null
  } catch {
    return null
  }
}

function setToken(token: string | null) {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, accessToken: token }))
  } catch {
    /* ignore */
  }
}

let refreshing: Promise<string | null> | null = null

// Swaps the httpOnly refresh cookie for a new access token (one at a time).
async function refreshToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = apiRequest<{ accessToken: string }>('/auth/refresh', { method: 'POST' })
      .then((d) => {
        setToken(d.accessToken)
        return d.accessToken
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

/** apiRequest with the signed-in user's token, refreshing it once if it expired. */
export async function authedRequest<T>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const token = getToken()
  try {
    return await apiRequest<T>(path, { ...options, token })
  } catch (err) {
    if (token && err instanceof ApiError && err.status === 401) {
      const fresh = await refreshToken()
      if (fresh) return apiRequest<T>(path, { ...options, token: fresh })
      // Refresh failed: the session is over
      setToken(null)
    }
    throw err
  }
}

// ── Start-up data ────────────────────────────────────────────────────────────

export interface BootstrapData<TClub, TEvent, TSlot, TApp, TUser> {
  clubs: TClub[]
  events: TEvent[]
  slots: TSlot[]
  applications: TApp[]
  // Club posts (Announcement shape) and saved card keys ("event:<id>")
  posts?: unknown[]
  saves?: string[]
  // University events, and whether this account may change them
  universityEvents?: unknown[]
  canEditEvents?: boolean
  followedSports?: string[]
  user: TUser | null
}

export function fetchBootstrap<TClub, TEvent, TSlot, TApp, TUser>() {
  return authedRequest<BootstrapData<TClub, TEvent, TSlot, TApp, TUser>>('/bootstrap')
}

// ── Background writes ────────────────────────────────────────────────────────

let queue: Promise<unknown> = Promise.resolve()
let onSyncFailure: (() => void) | null = null

/** Called after a failed write, to reload the cache from the server. */
export function setSyncFailureHandler(fn: () => void) {
  onSyncFailure = fn
}

const FRIENDLY: Record<string, string> = {
  SLOT_TAKEN: 'That interview slot was just taken. Please pick another one.',
  ALREADY_APPLIED: 'You already applied to this club.',
  RECRUITMENT_CLOSED: 'This club is not recruiting right now.',
  SLOT_BOOKED: 'That slot is booked, so it can’t be removed.',
}

/**
 * Sends a change to the API after any earlier ones finish, so dependent
 * writes (apply, then book a slot) arrive in order. The local cache has
 * already been updated; if the server refuses, the user is told and the
 * cache is reloaded from the server.
 */
export function syncWrite(method: 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): void {
  if (!BACKEND_ENABLED || !getToken()) return
  queue = queue
    .then(() => authedRequest(path, { method, body }))
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Could not save your change.'
      console.error(`[sync] ${method} ${path} failed:`, message)
      window.dispatchEvent(
        new CustomEvent(SYNC_ERROR_EVENT, {
          detail: FRIENDLY[message] || `Couldn’t save to the server: ${message}`,
        })
      )
      onSyncFailure?.()
    })
}

/** Resolves when every queued write has been sent (used before reloading data). */
export function writesSettled(): Promise<unknown> {
  return queue
}
