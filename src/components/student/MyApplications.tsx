import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { getClub, getSlots, getStudentApplications, refreshStudentUpdates } from '../../lib/db'
import { APPLICATION_STATUS } from '../../lib/applicationStatus'
import { cn } from '../../lib/utils'

/** The student's applications and where each one stands. */
export function MyApplications({ studentId }: { studentId: string }) {
  const navigate = useNavigate()
  // Bumped when the fetch below finishes, to re-read the cache
  const [, setFetched] = useState(0)

  useEffect(() => {
    void refreshStudentUpdates(studentId).then(() => setFetched((n) => n + 1))
  }, [studentId])

  const applications = getStudentApplications(studentId)
    .slice()
    .sort((a, b) => Date.parse(b.appliedAt) - Date.parse(a.appliedAt))

  return (
    <div className="rounded-2xl p-4 bg-surface shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-widest mb-3 font-body text-ink-muted">My Applications</p>
      {applications.length === 0 ? (
        <p className="text-xs font-body text-ink-muted">You haven't applied to any club yet.</p>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const club = getClub(app.clubId)
            const status = APPLICATION_STATUS[app.status]
            const slot = app.status === 'interview_scheduled'
              ? getSlots(app.clubId).find((s) => s.id === app.slotId)
              : undefined
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => club && navigate(`/student/clubs/${club.slug}`)}
                className="w-full flex items-start gap-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold font-body text-ink truncate">{club?.name ?? 'Club'}</span>
                  <span className="block text-[10px] font-body text-ink-muted truncate">
                    {app.committeeName ? `${app.committeeName} · applied` : 'Applied'} {format(new Date(app.appliedAt), 'd MMM yyyy')}
                  </span>
                  {slot && (
                    <span className="block text-[10px] font-body text-ink">
                      Interview {format(new Date(slot.datetime), 'EEE d MMM, h:mm a')}
                    </span>
                  )}
                </span>
                <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold font-body flex-shrink-0', status.className)}>
                  {status.label}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
