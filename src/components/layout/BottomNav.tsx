import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Settings, Building2, BarChart3 } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'
import { FlagIcon, IdCardIcon, MegaphoneIcon, PinboardIcon, TicketIcon } from './navIcons'

const studentItems = [
  { to: '/student/home', icon: PinboardIcon, label: 'Home' },
  { to: '/student/clubs', icon: FlagIcon, label: 'Clubs' },
  { to: '/student/events', icon: TicketIcon, label: 'Events' },
  { to: '/student/recruit', icon: MegaphoneIcon, label: 'Recruit' },
  { to: '/student/profile', icon: IdCardIcon, label: 'Profile' },
]

const adminItems = [
  { to: '/admin/feed', icon: LayoutDashboard, label: 'Feed' },
  { to: '/admin/manage', icon: Settings, label: 'Manage' },
  { to: '/admin/club', icon: Building2, label: 'Club' },
  { to: '/admin/stats', icon: BarChart3, label: 'Stats' },
]

interface BottomNavProps {
  role: 'student' | 'admin'
}

export function BottomNav({ role }: BottomNavProps) {
  const { isDark } = useTheme()
  const location = useLocation()
  const items = role === 'admin' ? adminItems : studentItems

  return (
    <nav
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 px-2 pb-2"
      style={{ maxWidth: '430px' }}
    >
      <div
        className="flex items-center justify-around rounded-2xl px-2 py-2.5 mx-2"
        style={{
          background: isDark ? 'rgba(30,26,54,0.95)' : 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(20px)',
          borderTop: `1px solid ${isDark ? '#2A2547' : '#E4E2EC'}`,
          boxShadow: isDark
            ? '0 -1px 0 rgba(255,255,255,0.05), 0 8px 32px rgba(0,0,0,0.4)'
            : '0 -1px 0 rgba(0,0,0,0.06), 0 8px 32px rgba(0,0,0,0.12)',
        }}
      >
        {items.map(({ to, icon: Icon, label }) => {
          const active = location.pathname.startsWith(to)
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'relative flex flex-col items-center gap-1 min-w-14 px-1 py-1',
                active ? 'text-brand-text' : isDark ? 'text-ink-muted' : 'text-ink-subtle'
              )}
            >
              {active ? (
                <>
                  {/* The Clubify pin marks your tab, standing on the logo's lime spot.
                      The empty box keeps the name where the other names are. */}
                  <span aria-hidden="true" className="block w-[22px] h-[22px]" />
                  <span data-pin aria-hidden="true" className="absolute -top-7 left-1/2 -translate-x-1/2 w-[46px] h-[46px]">
                    <span className="absolute inset-0 rotate-45 rounded-[50%_50%_4px_50%] bg-brand shadow-[0_6px_14px_rgba(75,43,238,0.35)]" />
                    <Icon size={22} className="absolute inset-0 m-auto text-on-brand" />
                  </span>
                  <span aria-hidden="true" className="absolute top-[23px] left-1/2 -translate-x-1/2 w-[18px] h-1.5 rounded-[50%] bg-accent" />
                </>
              ) : (
                <Icon size={22} />
              )}
              <span className="text-[10px] font-semibold tracking-wide font-body">{label}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
