// Converts database rows (snake_case) to the shapes the app uses (camelCase,
// see src/data/types.ts and src/lib/db.ts in the frontend), and back.

const ROLE_TO_APP = { student: 'student', club_admin: 'admin', super_admin: 'admin' }

function toCommittee(r) {
  return { id: r.id, name: r.name, description: r.description || '', spotsAvailable: r.spots_available ?? 0 }
}

function toEvent(r) {
  return {
    id: r.id,
    clubId: r.club_id,
    title: r.title,
    date: r.date,
    time: r.time || '',
    location: r.location || '',
    description: r.description || '',
    type: r.type || 'Workshop',
    ...(r.image ? { image: r.image } : {}),
    ...(r.genre ? { genre: r.genre } : {}),
    ...(r.sport ? { sport: r.sport } : {}),
    ...(r.end_date ? { endDate: r.end_date } : {}),
    ...Object.fromEntries(['price', 'included', 'organiser', 'licence', 'whatsapp'].filter((k) => r[k]).map((k) => [k, r[k]])),
    ...(r.team ? { team: r.team } : {}),
    ...(r.signup_deadline ? { signupDeadline: r.signup_deadline } : {}),
    ...(r.link ? { link: r.link } : {}),
  }
}

function toMember(r) {
  return {
    id: r.id,
    name: r.name,
    role: r.role,
    avatar: r.avatar_url || '',
  }
}

function toClub(r, { committees = [], events = [], staff = [] } = {}) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    category: r.category,
    logo: r.logo || '',
    coverImage: r.cover_image || '',
    description: r.description || '',
    mission: r.mission || '',
    memberCount: r.member_count ?? 0,
    followerCount: r.follower_count ?? 0,
    founded: r.founded ?? null,
    contactEmail: r.contact_email || '',
    socialLinks: r.social_links || {},
    tags: r.tags || [],
    isRecruiting: !!r.is_recruiting,
    ...(r.recruitment_deadline ? { recruitmentDeadline: r.recruitment_deadline } : {}),
    ...(r.spots_left != null ? { spotsLeft: r.spots_left } : {}),
    committees: committees.map(toCommittee),
    events: events.map(toEvent),
    members: staff.map(toMember),
    spotlightContent: r.spotlight || {},
    whoShouldJoin: r.who_should_join || '',
  }
}

function toSlot(r) {
  return {
    id: r.id,
    clubId: r.club_id,
    committeeId: r.committee_id || '',
    datetime: r.datetime,
    isBooked: !!r.is_booked,
    ...(r.booked_by ? { bookedByStudentId: r.booked_by } : {}),
  }
}

// r may carry joined `profiles` and `committees` rows; slotId comes from the
// interview_slots row that points at this application.
function toApplication(r, slotId) {
  return {
    id: r.id,
    studentId: r.user_id,
    studentName: r.profiles?.name || '',
    studentEmail: r.profiles?.email || '',
    clubId: r.club_id,
    committeeId: r.committee_id || '',
    committeeName: r.committees?.name || '',
    status: r.status,
    appliedAt: r.created_at,
    ...(slotId ? { slotId } : {}),
  }
}

function toUser(p, { joinedClubs = [], managedClubId } = {}) {
  const fields = [p.name, p.guc_id, p.faculty, p.year, p.bio, p.avatar_url]
  const completion = Math.round((fields.filter(Boolean).length / fields.length) * 100)
  return {
    id: p.id,
    name: p.name,
    ...(p.nickname ? { nickname: p.nickname } : {}),
    email: p.email,
    gucId: p.guc_id || '',
    faculty: p.faculty || '',
    year: p.year ?? 1,
    avatar:
      p.avatar_url ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(p.email)}&backgroundColor=b6e3f4`,
    bio: p.bio || '',
    role: ROLE_TO_APP[p.role] || 'student',
    ...(managedClubId ? { managedClubId } : {}),
    joinedClubs,
    attendedSessions: 0,
    totalSessions: 0,
    warnings: Array.isArray(p.warnings) ? p.warnings.map((w) => (typeof w === 'string' ? w : w?.reason || '')) : [],
    profileCompletion: completion,
  }
}

// Club fields an admin may change from the app, app name -> column name
const CLUB_WRITABLE = {
  name: 'name',
  category: 'category',
  logo: 'logo',
  coverImage: 'cover_image',
  description: 'description',
  mission: 'mission',
  contactEmail: 'contact_email',
  socialLinks: 'social_links',
  tags: 'tags',
  isRecruiting: 'is_recruiting',
  recruitmentDeadline: 'recruitment_deadline',
  spotsLeft: 'spots_left',
  spotlightContent: 'spotlight',
  whoShouldJoin: 'who_should_join',
  founded: 'founded',
}

function fromClubUpdates(body) {
  const row = {}
  for (const [key, col] of Object.entries(CLUB_WRITABLE)) {
    if (body[key] !== undefined) row[col] = body[key]
  }
  return row
}

const EVENT_WRITABLE = { title: 'title', date: 'date', time: 'time', location: 'location', description: 'description', type: 'type', image: 'image' }

function fromEventUpdates(body) {
  const row = {}
  for (const [key, col] of Object.entries(EVENT_WRITABLE)) {
    if (body[key] !== undefined) row[col] = body[key] === '' && key === 'image' ? null : body[key]
  }
  return row
}

const PROFILE_WRITABLE = { name: 'name', nickname: 'nickname', gucId: 'guc_id', faculty: 'faculty', year: 'year', bio: 'bio', avatar: 'avatar_url' }

function fromProfileUpdates(body) {
  const row = {}
  for (const [key, col] of Object.entries(PROFILE_WRITABLE)) {
    if (body[key] !== undefined) row[col] = body[key]
  }
  return row
}

// A file attached to a post (post_files row). Where it's stored stays on the server.
function toPostFile(r) {
  return { id: r.id, name: r.name, type: r.mime_type === 'application/pdf' ? 'pdf' : 'image', mimeType: r.mime_type, size: r.size }
}

// Club post (announcements row) in the app's Announcement shape
function toPost(r) {
  const files = [...(r.post_files || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  return {
    id: r.id,
    clubId: r.club_id,
    title: r.title,
    body: r.body,
    ...(r.image_url ? { imageUrl: r.image_url } : {}),
    targetAudience: r.audience === 'members' ? 'Members' : 'All',
    createdAt: r.created_at,
    author: r.author_name || r.club_name || '',
    ...(files.length ? { attachments: files.map(toPostFile) } : {}),
  }
}

module.exports = {
  toPost, toPostFile,
  toClub, toCommittee, toEvent, toMember, toSlot, toApplication, toUser,
  fromClubUpdates, fromEventUpdates, fromProfileUpdates, CLUB_WRITABLE,
}
