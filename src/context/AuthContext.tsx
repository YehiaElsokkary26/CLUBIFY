import React, { createContext, useContext, useState, useEffect } from 'react'
import type { User } from '../data/types'
import { studentUser, adminUser, guestUser } from '../data/users'
import { initDB, getAdminClubId, getClub, replaceAll, clearPrivateData } from '../lib/db'
import type { Application, InterviewSlot } from '../lib/db'
import type { Club, ClubEvent } from '../data/types'
import { apiRequest, ApiError } from '../lib/api'
import {
  BACKEND_ENABLED, authedRequest, fetchBootstrap, getToken, setSyncFailureHandler, syncWrite, writesSettled,
  DATA_REFRESHED_EVENT,
} from '../lib/backend'

// Initialize the DB once on import
initDB()

const DEMO_STUDENT: User = {
  id: 'demo-student',
  name: 'Youssef Mahmoud',
  email: 'youssef.mahmoud@guc.edu.eg',
  gucId: '49-12345',
  faculty: 'Media Engineering & Technology',
  year: 3,
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=youssef&backgroundColor=b6e3f4',
  bio: 'CS student passionate about tech, media, and making a difference.',
  role: 'student',
  joinedClubs: [],
  attendedSessions: 14,
  totalSessions: 18,
  warnings: [],
  profileCompletion: 75,
}

const DEMO_ADMIN: User = {
  id: 'demo-admin',
  name: 'Sara Ahmed',
  email: 'sara.ahmed@guc.edu.eg',
  gucId: '49-67890',
  faculty: 'Management Technology',
  year: 4,
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sara&backgroundColor=ffdfbf',
  bio: 'President of GUC Enactus. Passionate about entrepreneurship and student leadership.',
  role: 'admin',
  managedClubId: 'guc-insider',
  joinedClubs: ['guc-insider'],
  attendedSessions: 28,
  totalSessions: 30,
  warnings: [],
  profileCompletion: 95,
}

interface AuthContextValue {
  user: User | null
  role: 'student' | 'admin' | null
  isGuest: boolean
  isLoading: boolean
  accessToken: string | null
  login: (email: string, password: string) => Promise<boolean>
  loginAsGuest: () => void
  loginAsAdmin: (email: string, password: string) => Promise<boolean>
  loginAsDemo: (demoRole: 'student' | 'admin') => void
  logout: () => void
  // Removes a student's account for good (API mode only), then signs out
  deleteAccount: (password: string) => Promise<void>
  updateUser: (updates: Partial<User>) => void
  attendEvent: (eventId: string) => void
  // 'signed_in' (offline demo), 'check_email' (API: confirm the email
  // first) or false if the email is taken
  registerUser: (name: string, email: string, password: string) => Promise<RegisterResult>
  resendVerification: (email: string) => Promise<void>
  joinClub: (clubId: string) => void
  leaveClub: (clubId: string) => void
}

export type RegisterResult = 'signed_in' | 'check_email' | false

const AuthContext = createContext<AuthContextValue | null>(null)

const USERS_KEY = 'clubify_users'
const CREDENTIALS_KEY = 'clubify_credentials'

// ── API mode helpers ─────────────────────────────────────────────────────────

interface ApiSession { user: User; accessToken: string }

/**
 * Reloads clubs, events, slots and applications from the API into the local
 * cache. Returns the signed-in user as the server sees them, null for a
 * guest, or undefined if the server could not be reached (cache kept).
 */
async function hydrateFromApi(): Promise<User | null | undefined> {
  try {
    await writesSettled()
    const data = await fetchBootstrap<Club, ClubEvent, InterviewSlot, Application, User>()
    replaceAll(data)
    return data.user
  } catch (err) {
    console.error('[sync] could not load data from the server:', err)
    return undefined
  }
}

// Message for errors that aren't "wrong password" (server down, rate limit…)
function rethrowUnexpected(err: unknown): never | false {
  if (err instanceof ApiError && (err.status === 401 || err.status === 409)) return false
  throw err instanceof Error ? err : new Error('Something went wrong. Please try again.')
}

// Profile fields the API stores (PATCH /auth/me)
const PROFILE_FIELDS = ['name', 'nickname', 'gucId', 'faculty', 'year', 'bio', 'avatar'] as const

function readStore<T>(key: string): Record<string, T> {
  try { return JSON.parse(localStorage.getItem(key) || '{}') } catch { return {} }
}

async function hashPassword(email: string, password: string): Promise<string> {
  const input = `${email}:${password}`
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  // crypto.subtle only exists on secure origins; plain-http LAN testing falls back to FNV-1a
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 0x01000193)
  return `fnv-${(h >>> 0).toString(16)}`
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<'student' | 'admin' | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [accessToken, setAccessToken] = useState<string | null>(null)

  const saveSession = (u: User, r: 'student' | 'admin', ig = false, token: string | null = null) => {
    localStorage.setItem('clubify_session', JSON.stringify({ user: u, role: r, isGuest: ig, accessToken: token }))
    setUser(u)
    setRole(r)
    setIsGuest(ig)
    setAccessToken(token)
  }

  useEffect(() => {
    let restored: { user: User; role: 'student' | 'admin'; isGuest?: boolean; accessToken?: string | null } | null = null
    const saved = localStorage.getItem('clubify_session')
    if (saved) {
      try {
        restored = JSON.parse(saved)
        setUser(restored!.user)
        setRole(restored!.role)
        setIsGuest(restored!.isGuest ?? false)
        setAccessToken(restored!.accessToken ?? null)
      } catch {
        localStorage.removeItem('clubify_session')
      }
    }
    if (!BACKEND_ENABLED) {
      setIsLoading(false)
      return
    }

    // API mode: load fresh data before showing pages, but never wait forever
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        setIsLoading(false)
      }
    }
    const timer = setTimeout(finish, 6000)
    hydrateFromApi().then((serverUser) => {
      if (serverUser) {
        // Keep app-only fields (attended events…) and take the server's profile
        const merged = { ...restored?.user, ...serverUser } as User
        saveSession(merged, merged.role, false, getToken())
      } else if (serverUser === null && restored?.accessToken && !getToken()) {
        // The saved sign-in expired and couldn't be refreshed
        localStorage.removeItem('clubify_session')
        setUser(null)
        setRole(null)
        setAccessToken(null)
      }
      clearTimeout(timer)
      finish()
    })

    // After a refused write, reload and redraw so the screen matches the server
    setSyncFailureHandler(() => {
      void hydrateFromApi().then(() => window.dispatchEvent(new Event(DATA_REFRESHED_EVENT)))
    })
  }, [])

  const loginAsDemo = (demoRole: 'student' | 'admin') => {
    const demoUser = demoRole === 'admin' ? DEMO_ADMIN : DEMO_STUDENT
    saveSession(demoUser, demoRole)
    if (demoRole === 'student') {
      localStorage.setItem('clubify_onboarded', 'true')
      localStorage.setItem('clubify_terms_accepted', 'true')
    }
  }

  const registerUser = async (name: string, email: string, password: string): Promise<RegisterResult> => {
    if (BACKEND_ENABLED) {
      // The API emails a confirmation link and starts no session; the user
      // signs in after confirming.
      await apiRequest('/auth/register', {
        method: 'POST',
        body: { name: name.trim(), email: email.trim().toLowerCase(), password },
      })
      return 'check_email'
    }
    const key = email.trim().toLowerCase()
    const users = readStore<User>(USERS_KEY)
    if (users[key] || users[email.trim()] || key === studentUser.email.toLowerCase()) return false
    const newUser: User = {
      id: `user-${Date.now()}`,
      name,
      email: key,
      gucId: '',
      faculty: 'GUC',
      year: 1,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(key)}&backgroundColor=b6e3f4`,
      bio: '',
      role: 'student',
      joinedClubs: [],
      attendedSessions: 0,
      totalSessions: 0,
      warnings: [],
      profileCompletion: 30,
    }
    users[key] = newUser
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
    const creds = readStore<string>(CREDENTIALS_KEY)
    creds[key] = await hashPassword(key, password)
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(creds))
    saveSession(newUser, 'student')
    return 'signed_in'
  }

  const resendVerification = async (email: string): Promise<void> => {
    if (!BACKEND_ENABLED) return
    await apiRequest('/auth/resend-verification', { method: 'POST', body: { email: email.trim().toLowerCase() } })
  }

  // Signs in through the API; `want` is the tab the user picked on the login page.
  const apiLogin = async (email: string, password: string, want: 'student' | 'admin'): Promise<boolean> => {
    let session: ApiSession
    try {
      session = await apiRequest<ApiSession>('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      })
    } catch (err) {
      return rethrowUnexpected(err)
    }
    if (session.user.role !== want) {
      void apiRequest('/auth/logout', { method: 'POST' }).catch(() => {})
      throw new Error(
        want === 'admin'
          ? 'This account isn’t a club admin. Switch to Student to sign in.'
          : 'This is a club admin account. Switch to the Admin tab to sign in.'
      )
    }
    saveSession(session.user, session.user.role, false, session.accessToken)
    await hydrateFromApi()
    return true
  }

  const login = async (email: string, password: string): Promise<boolean> => {
    if (BACKEND_ENABLED) return apiLogin(email, password, 'student')
    await new Promise((r) => setTimeout(r, 800))
    const key = email.trim().toLowerCase()
    if (key === studentUser.email.toLowerCase()) {
      // Offline demo mode has no real accounts, so any password opens the demo
      // student. With the API, sign-in is checked by Supabase Auth instead.
      if (!password) return false
      saveSession(studentUser, 'student')
      return true
    }
    const users = readStore<User>(USERS_KEY)
    const persisted = users[key] ?? users[email.trim()]
    if (!persisted) return false
    const creds = readStore<string>(CREDENTIALS_KEY)
    const hash = await hashPassword(key, password)
    if (!creds[key]) {
      // Accounts created before passwords were stored adopt the first password used
      creds[key] = hash
      localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(creds))
    } else if (creds[key] !== hash) {
      return false
    }
    saveSession(persisted, 'student')
    return true
  }

  const loginAsAdmin = async (email: string, password: string): Promise<boolean> => {
    if (BACKEND_ENABLED) return apiLogin(email, password, 'admin')
    await new Promise((r) => setTimeout(r, 800))
    const managedClubId = getAdminClubId(email.trim())
    // Offline demo mode: any password opens a demo admin account (see login above)
    if (!managedClubId || !password) return false
    const normalized = email.trim().toLowerCase()
    // Same demo accounts as supabase/seed.sql: Sara for INSIDER, a club officer for every other club
    const club = getClub(managedClubId)
    const adminWithClub: User = normalized === adminUser.email
      ? { ...adminUser, managedClubId }
      : {
          ...adminUser,
          id: `admin-${managedClubId}`,
          name: `${club?.name ?? 'Club'} Admin`,
          email: normalized,
          gucId: '',
          faculty: 'GUC',
          year: 4,
          bio: `Club officer at ${club?.name ?? 'the club'}.`,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(club?.slug ?? managedClubId)}-admin`,
          managedClubId,
          joinedClubs: [managedClubId],
        }
    saveSession(adminWithClub, 'admin')
    return true
  }

  const loginAsGuest = () => {
    saveSession(guestUser, 'student', true)
  }

  const logout = () => {
    if (BACKEND_ENABLED && getToken()) {
      void apiRequest('/auth/logout', { method: 'POST' }).catch(() => {})
    }
    endSession()
  }

  // Forgets who was signed in on this device
  const endSession = () => {
    localStorage.removeItem('clubify_session')
    setUser(null)
    setRole(null)
    setIsGuest(false)
    setAccessToken(null)
    if (BACKEND_ENABLED) clearPrivateData()
  }

  const deleteAccount = async (password: string): Promise<void> => {
    await writesSettled() // anything still being saved needs the account
    await authedRequest('/auth/me', { method: 'DELETE', body: { password } })
    // Also what this device remembers about them
    for (const key of ['clubify_onboarded', 'clubify_onboarding_prefs', 'clubify_terms_accepted', 'clubify_notifs_inbox']) {
      localStorage.removeItem(key)
    }
    endSession()
  }

  const updateUser = (updates: Partial<User>) => {
    if (!user) return
    if (BACKEND_ENABLED && !isGuest) {
      const body: Record<string, unknown> = {}
      for (const f of PROFILE_FIELDS) if (updates[f] !== undefined) body[f] = updates[f]
      if (Object.keys(body).length) {
        void authedRequest('/auth/me', { method: 'PATCH', body }).catch((err) =>
          console.error('[sync] profile update failed:', err)
        )
      }
    }
    const updated = { ...user, ...updates }
    setUser(updated)
    const saved = localStorage.getItem('clubify_session')
    if (saved) {
      try {
        const session = JSON.parse(saved)
        localStorage.setItem('clubify_session', JSON.stringify({ ...session, user: updated }))
      } catch {
        /* ignore */
      }
    }
  }

  const attendEvent = (eventId: string) => {
    if (!user) return
    const attended = user.attendedEventIds ?? []
    if (attended.includes(eventId)) return
    updateUser({
      attendedEventIds: [...attended, eventId],
      attendedSessions: (user.attendedSessions ?? 0) + 1,
    })
  }

  const joinClub = (clubId: string) => {
    if (!user) return
    if (user.joinedClubs.includes(clubId)) return
    const updated = [...user.joinedClubs, clubId]
    updateUser({ joinedClubs: updated })
    syncWrite('POST', `/clubs/${clubId}/follow`)
    const users = (() => { try { return JSON.parse(localStorage.getItem('clubify_users') || '{}') } catch { return {} } })()
    if (users[user.email]) { users[user.email].joinedClubs = updated; localStorage.setItem('clubify_users', JSON.stringify(users)) }
  }

  const leaveClub = (clubId: string) => {
    if (!user) return
    const updated = user.joinedClubs.filter((id) => id !== clubId)
    updateUser({ joinedClubs: updated })
    syncWrite('DELETE', `/clubs/${clubId}/follow`)
    const users = (() => { try { return JSON.parse(localStorage.getItem('clubify_users') || '{}') } catch { return {} } })()
    if (users[user.email]) { users[user.email].joinedClubs = updated; localStorage.setItem('clubify_users', JSON.stringify(users)) }
  }

  return (
    <AuthContext.Provider value={{ user, role, isGuest, isLoading, accessToken, login, loginAsGuest, loginAsAdmin, loginAsDemo, logout, deleteAccount, updateUser, attendEvent, registerUser, resendVerification, joinClub, leaveClub }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
