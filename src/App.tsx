import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './components/shared/Toast'
import { PhoneFrame } from './components/layout/PhoneFrame'
import { StudentShell } from './components/layout/StudentShell'
import { AdminShell } from './components/layout/AdminShell'
import { DATA_REFRESHED_EVENT } from './lib/backend'

// Auth pages
import { Login } from './pages/auth/Login'
import { Signup } from './pages/auth/Signup'
import { Onboarding } from './pages/auth/Onboarding'
import { Terms } from './pages/auth/Terms'
import { ForgotPassword } from './pages/auth/ForgotPassword'
import { ResetPassword } from './pages/auth/ResetPassword'

// Student pages
import { Home } from './pages/student/Home'
import { Clubs } from './pages/student/Clubs'
import { ClubDetail } from './pages/student/ClubDetail'
import { Recruit } from './pages/student/Recruit'
import { Apply } from './pages/student/Apply'
import { Profile } from './pages/student/Profile'
import { Settings } from './pages/student/Settings'
import { Notifications } from './pages/student/Notifications'
import { Ushering } from './pages/student/Ushering'
import { Events } from './pages/student/Events'
import { Tryouts } from './pages/student/Tryouts'
import { EventDetail } from './pages/student/EventDetail'
import { UniversityEvents } from './pages/student/UniversityEvents'

// Admin pages
import { AdminFeed } from './pages/admin/Feed'
import { AdminManage } from './pages/admin/Manage'
import { AdminClub } from './pages/admin/ClubPreview'
import { AdminStats } from './pages/admin/Stats'
import { AdminProfile } from './pages/admin/Profile'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 5, retry: false } },
})

function AppRoutes() {
  const { role, isLoading } = useAuth()
  // Bumped when the data cache is reloaded after a refused change, so pages
  // re-read it instead of showing what the server rejected
  const [dataVersion, setDataVersion] = useState(0)
  useEffect(() => {
    const bump = () => setDataVersion((v) => v + 1)
    window.addEventListener(DATA_REFRESHED_EVENT, bump)
    return () => window.removeEventListener(DATA_REFRESHED_EVENT, bump)
  }, [])

  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <Routes key={dataVersion}>
      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Student */}
      <Route path="/student" element={<StudentShell />}>
        <Route path="home" element={<Home />} />
        <Route path="clubs" element={<Clubs />} />
        <Route path="clubs/:slug" element={<ClubDetail />} />
        <Route path="recruit" element={<Recruit />} />
        <Route path="ushering" element={<Ushering />} />
        <Route path="events" element={<Events />} />
        <Route path="tryouts" element={<Tryouts />} />
        <Route path="events/:eventId" element={<EventDetail />} />
        <Route path="university-events" element={<UniversityEvents />} />
        <Route path="apply/:clubId" element={<Apply />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<AdminShell />}>
        <Route path="feed" element={<AdminFeed />} />
        <Route path="manage" element={<AdminManage />} />
        <Route path="club" element={<AdminClub />} />
        <Route path="stats" element={<AdminStats />} />
        <Route path="profile" element={<AdminProfile />} />
      </Route>

      {/* Default redirect */}
      <Route
        path="/"
        element={
          role === 'admin'
            ? <Navigate to="/admin/feed" replace />
            : role === 'student'
            ? <Navigate to="/student/home" replace />
            : <Navigate to="/login" replace />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <PhoneFrame>
                <AppRoutes />
              </PhoneFrame>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
