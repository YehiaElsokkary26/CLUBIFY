import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { BottomNav } from './BottomNav'

export function AdminShell() {
  const { role } = useAuth()

  // Admin pages need an admin session; anyone else goes back to the right place
  if (role !== 'admin') return <Navigate to={role === 'student' ? '/student/home' : '/login'} replace />

  return (
    <div
      className="relative flex flex-col h-full min-h-[var(--screen-h)]"
      style={{ background: 'var(--background)' }}
    >
      <div className="flex-1 overflow-hidden">
        <Outlet />
      </div>
      <BottomNav role="admin" />
    </div>
  )
}
