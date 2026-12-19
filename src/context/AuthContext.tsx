import React, { createContext, useContext, useState, useEffect } from 'react'
import type { User } from '../data/types'
import { studentUser, adminUser, guestUser } from '../data/users'
import { initDB, getAdminClubId } from '../lib/db'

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
  updateUser: (updates: Partial<User>) => void
  attendEvent: (eventId: string) => void
  registerUser: (name: string, email: string, password: string) => Promise<boolean>
  joinClub: (clubId: string) => void
  leaveClub: (clubId: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const DEMO_PASSWORD = 'demo1234'
const USERS_KEY = 'clubify_users'
const CREDENTIALS_KEY = 'clubify_credentials'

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

  useEffect(() => {
    const saved = localStorage.getItem('clubify_session')
    if (saved) {
      try {
        const { user: u, role: r, isGuest: ig, accessToken: t } = JSON.parse(saved)
        setUser(u)
        setRole(r)
        setIsGuest(ig ?? false)
        setAccessToken(t ?? null)
      } catch {
        localStorage.removeItem('clubify_session')
      }
    }
    setIsLoading(false)
  }, [])

  const saveSession = (u: User, r: 'student' | 'admin', ig = false, token: string | null = null) => {
    localStorage.setItem('clubify_session', JSON.stringify({ user: u, role: r, isGuest: ig, accessToken: token }))
    setUser(u)
    setRole(r)
    setIsGuest(ig)
    setAccessToken(token)
  }

  const loginAsDemo = (demoRole: 'student' | 'admin') => {
    const demoUser = demoRole === 'admin' ? DEMO_ADMIN : DEMO_STUDENT
    saveSession(demoUser, demoRole)
    if (demoRole === 'student') {
      localStorage.setItem('clubify_onboarded', 'true')
      localStorage.setItem('clubify_terms_accepted', 'true')
    }
  }

  const registerUser = async (name: string, email: string, password: string): Promise<boolean> => {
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
    return true
  }

  const login = async (email: string, password: string): Promise<boolean> => {
    await new Promise((r) => setTimeout(r, 800))
    const key = email.trim().toLowerCase()
    if (key === studentUser.email.toLowerCase()) {
      if (password !== DEMO_PASSWORD) return false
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
    await new Promise((r) => setTimeout(r, 800))
    const managedClubId = getAdminClubId(email.trim())
    if (!managedClubId || password !== DEMO_PASSWORD) return false
    const adminWithClub: User = { ...adminUser, managedClubId, email: email.trim().toLowerCase() }
    saveSession(adminWithClub, 'admin')
    return true
  }

  const loginAsGuest = () => {
    saveSession(guestUser, 'student', true)
  }

  const logout = () => {
    localStorage.removeItem('clubify_session')
    setUser(null)
    setRole(null)
    setIsGuest(false)
    setAccessToken(null)
  }

  const updateUser = (updates: Partial<User>) => {
    if (!user) return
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
    const users = (() => { try { return JSON.parse(localStorage.getItem('clubify_users') || '{}') } catch { return {} } })()
    if (users[user.email]) { users[user.email].joinedClubs = updated; localStorage.setItem('clubify_users', JSON.stringify(users)) }
  }

  const leaveClub = (clubId: string) => {
    if (!user) return
    const updated = user.joinedClubs.filter((id) => id !== clubId)
    updateUser({ joinedClubs: updated })
    const users = (() => { try { return JSON.parse(localStorage.getItem('clubify_users') || '{}') } catch { return {} } })()
    if (users[user.email]) { users[user.email].joinedClubs = updated; localStorage.setItem('clubify_users', JSON.stringify(users)) }
  }

  return (
    <AuthContext.Provider value={{ user, role, isGuest, isLoading, accessToken, login, loginAsGuest, loginAsAdmin, loginAsDemo, logout, updateUser, attendEvent, registerUser, joinClub, leaveClub }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
