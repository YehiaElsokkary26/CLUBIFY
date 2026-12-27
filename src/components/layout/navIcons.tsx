/**
 * The student bar's icons: each is something from university life. Same size
 * and line weight as the other icons in the app, coloured by their parent.
 */
interface IconProps {
  size?: number
  className?: string
}

function icon(shapes: React.ReactNode) {
  return function NavIcon({ size = 22, className }: IconProps) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}
        strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        {shapes}
      </svg>
    )
  }
}

/** Home: the pinboard. */
export const PinboardIcon = icon(<>
  <rect x="3" y="3" width="8" height="11" rx="2" />
  <rect x="13" y="3" width="8" height="7" rx="2" />
  <rect x="3" y="16" width="8" height="5" rx="2" />
  <rect x="13" y="12" width="8" height="9" rx="2" />
</>)

/** Clubs: a club's flag. */
export const FlagIcon = icon(<>
  <path d="M5 21.5V3" />
  <path d="M5 4h14l-3.2 4.6L19 13.2H5" />
</>)

/** Events: a ticket. */
export const TicketIcon = icon(<>
  <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
  <path d="M15 7v1.5M15 11.2v1.6M15 15.5V17" />
</>)

/** Recruit: a call for members. */
export const MegaphoneIcon = icon(<>
  <path d="M4 10.5v3A1.5 1.5 0 0 0 5.5 15H8l9 4.5v-15L8 9H5.5A1.5 1.5 0 0 0 4 10.5z" />
  <path d="M7.5 15l1.2 5H11l-1-4.5" />
  <path d="M20.5 9.5v5" />
</>)

/** Profile: the student ID. */
export const IdCardIcon = icon(<>
  <rect x="3" y="5.5" width="18" height="15" rx="2.5" />
  <path d="M9.5 5.5V3h5v2.5" />
  <circle cx="9" cy="12" r="1.9" />
  <path d="M6.2 17c.6-2.5 5-2.5 5.6 0M14.5 11.5H18M14.5 15H17" />
</>)
