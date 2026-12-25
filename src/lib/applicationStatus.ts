import type { ApplicationStatus } from './db'

/** How an application's status is shown to the student who sent it. */
export const APPLICATION_STATUS: Record<ApplicationStatus, { label: string; className: string }> = {
  pending:             { label: 'Under review',     className: 'bg-brand-tint text-ink' },
  interview_scheduled: { label: 'Interview booked', className: 'bg-accent-tint text-ink' },
  accepted:            { label: 'Accepted',         className: 'bg-success/15 text-success' },
  rejected:            { label: 'Not selected',     className: 'bg-surface-2 text-ink-muted' },
}
