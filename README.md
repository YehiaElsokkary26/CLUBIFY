# Clubify — GUC Student Activities Hub

A mobile-first student activities hub for the German University in Cairo (GUC), built as a premium consumer-grade frontend prototype.

## Tech Stack

- **React 18 + TypeScript** — Component architecture with full type safety
- **Vite** — Fast dev server and production builds
- **Tailwind CSS v4** — Utility-first styling with custom GUC color theme
- **Framer Motion** — Page transitions, card animations, staggered lists
- **React Router v6** — Client-side routing with nested layouts
- **React Query (@tanstack/react-query)** — Mock async data fetching with fake delays
- **Lucide React** — Icon library

## Setup & Run

The app runs in one of two modes:

- **Offline** (default): all data lives in the browser's localStorage, seeded from `src/data/`. Nothing else to run.
- **Connected**: the app talks to the Express API in `server/`, which stores everything in Supabase (Postgres + Auth). Set `VITE_API_URL` to switch.

```bash
npm install
npm run dev          # http://localhost:5173 (offline mode)
npm run build        # production build
npm run preview      # serve the build
```

## Connect the database

You need Docker (for the local database) and Node 22+.

```bash
# 1. Start a local Supabase and load the tables + demo data.
#    Pick your own password for the local demo accounts; it is never stored in the repo.
npm run db:up
DEMO_PASSWORD='choose-a-password' npm run db:reset

# 2. Configure and start the API
cp server/.env.example server/.env
#    fill in server/.env:
#      SUPABASE_URL=http://localhost:54321
#      SUPABASE_SERVICE_ROLE_KEY=<service_role key from supabase/local/README.md>
#      JWT_SECRET / JWT_REFRESH_SECRET = any two long random strings
npm --prefix server install
npm run server       # http://localhost:5000/api

# 3. Point the app at the API and start it
echo "VITE_API_URL=http://localhost:5000/api" > .env.local
npm run dev
```

**Using a hosted Supabase project instead:** in the Supabase SQL editor run the files in
`supabase/migrations/` in order, then `supabase/seed.sql`. Don't create the demo accounts
there: `scripts/create-demo-accounts.mjs` only runs against `localhost`. Put the project's URL and
secret key (Project Settings → API Keys) in `server/.env` as `SUPABASE_SERVICE_ROLE_KEY`. It is a
server secret: never put it in the app's `.env` or commit it. Under Authentication, keep
"Confirm email" on, set up an email sender (SMTP), and add the app's `/login` URL to the
allowed redirect URLs; Supabase's built-in sender is only meant for testing.

How it fits together:

- `supabase/migrations/` holds the schema. `supabase/seed.sql` is generated from
  `src/data/clubs.ts` by `npm run db:seed:generate`; re-run it after changing the built-in clubs.
  It contains no accounts or passwords.
- Demo accounts are created through Supabase Auth by `npm run db:demo-accounts`
  (`db:reset` runs it for you when `DEMO_PASSWORD` is set). Re-running it changes their password.
- `DEMO_PASSWORD=... npm run security:check` signs in as the demo users and tries known
  attacks on the local database (each should print `BLOCKED`), plus normal actions that
  should still work.
- At start-up and after sign-in the app loads clubs, events, interview slots and your
  applications from `GET /api/bootstrap` into its local cache. Changes (follow, apply, book
  a slot, accept/reject, edit a club, add/remove events) are saved locally at once and sent
  to the API in order. If the server refuses one (say, a slot someone else just booked),
  you get a message and the app reloads the server's data.
- Club admins can only change their own club; the API checks this on every request.
- New accounts must confirm their email before signing in. Locally no email leaves your
  machine: the confirmation emails land in Mailpit at http://localhost:54324. Open the
  link there, and you're sent back to the sign-in page. Demo accounts are already confirmed.
- Forgot your password? The sign-in screen emails a link (in Mailpit locally) that opens a
  page for choosing a new one. The link works once, and changing the password signs the
  account out everywhere. Supabase limits how many emails it sends per hour; if local links
  stop arriving after a lot of testing, run `docker restart clubify-supabase-auth-1`. A
  hosted project must list `<app address>/reset-password` as an allowed redirect URL.
- Club admins can attach up to 5 PDF, PNG or JPG files (8 MB each) to a post. Students
  open them from the post. A members-only post's files are only for the club's followers
  and admins. After pulling this, run `npm run db:up` and then `npm run db:reset`.
- Students can delete their account in Settings after entering their password. It removes
  their profile, photo, follows, applications and saved posts, and frees any interview slot
  they booked. Club admin accounts can't be deleted in the app. Supabase's own sign-in log
  keeps the email address.
- Not yet stored in the database: onboarding answers, settings and which notifications
  you have read. These still live in the browser in both modes.
- Students are notified about their applications. New posts don't notify them yet.

## Put it online

One server serves both the app and the API, so they share one address.

| Setting on the host | Value |
|---|---|
| Build command | `npm ci --include=dev && npm ci --prefix server && npm run build:host` |
| Start command | `npm start` |
| `CLIENT_URL` | the public address, such as `https://clubify.example.com` |
| `SUPABASE_URL` | from the Supabase project |
| `SUPABASE_SERVICE_ROLE_KEY` | a **secret** key (`sb_secret_…`), typed into the host only |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | two different random strings, 32 characters or more |

In the Supabase dashboard:

- Set up the database as in "Using a hosted Supabase project" above.
- Give each club its admin: [docs/club-admins.md](docs/club-admins.md).
- Authentication → URL Configuration: set the Site URL to the public address, and allow
  `<address>/login?verified=1` and `<address>/reset-password`.
- Authentication → SMTP: add your email sender.
- Authentication → Rate Limits: turn on **IP address forwarding**, or every student counts
  as the server. Raise the emails-per-hour and sign-up limits before recruitment opens.

Once it is live, open `<address>/api/health` on a phone: `yourAddress` should be the phone's
public IP (any "what is my IP" site shows it). If it isn't, set `TRUST_PROXY` one higher.

## Demo Credentials

- **Offline** (no `VITE_API_URL`): the app runs in demo mode with no real accounts, so any
  password signs in to the demo accounts below.
- **With the API**: use the `DEMO_PASSWORD` you chose when creating the local demo accounts.

### Student
- `youssef.mahmoud@guc.edu.eg`
- Or create an account on the Sign Up screen with any `@guc.edu.eg` email. With the API,
  confirm it from the email in Mailpit (http://localhost:54324) first.

### Club admin
- Switch to the "Admin" tab on the login screen
- `sara.ahmed@guc.edu.eg` (INSIDER), or `<club>.admin@guc.edu.eg` for each club:
  `inspire`, `mun`, `revive`, `ieee`, `vgs`, `athar`, `cura`, `ayb`, `tedx`, `insider`

### Guest Access
- Click "Continue as Guest" to browse without an account

## Features

### Student Shell
- **Home** — Pinterest-style **Discover GUC** feed: event posters, club posts, recruiting calls and suggested clubs, with filter chips, a "Today on campus" strip and saving
- **Clubs** — Searchable/filterable grid of 18 GUC clubs with favorites (persisted to localStorage)
- **Club Detail** — Full club page with About/Events/Members tabs, social links, recruitment status
- **Recruit** — Open recruitment listings with urgency indicators, deadline countdowns, spot progress bars
- **Apply** — Application flow: choose committee → pick interview slot (when the club has opened times) → confirm + confetti success screen
- **Profile** — User card, application status, attendance tracker, bio editing, joined clubs, upcoming activities
- **Settings** — Dark mode toggle, notifications, language selector (bottom sheet), sign out
- **Notifications** — Categorized notification feed with read/unread states

### Admin Shell (Club Officer)
- **Feed Manager** — Create/edit/delete club announcements with image support
- **Manage** — Edit Club of the Week, events, interview times, and social links
- **Club Preview** — Toggle between student view and edit mode
- **Stats** — Quick stat cards, monthly activity bar chart, application funnel

### Design Highlights
- **Phone frame** — Fixed 430px centered layout on desktop mimicking a real mobile app
- **Dark mode** — Full dark mode support, persisted to localStorage
- **Onboarding quiz** — 3-step interest quiz with club recommendations (shown once, localStorage)
- **Loading skeletons** — Shimmer skeletons replace spinners for all data loading
- **Toast notifications** — Feedback for all user actions (favorite, apply, post, save)
- **Optimistic updates** — Favorites update instantly in UI
- **Confetti animation** — Celebratory success screen after application submission
- **Recruitment alerts** — Pulsing dot banners for open recruitments

## Project Structure

```
src/
├── components/
│   ├── layout/       # PhoneFrame, StudentShell, AdminShell, BottomNav, TopBar
│   ├── cards/        # ClubCard, EventCard, RecruitmentCard, NotificationCard
│   └── shared/       # SearchBar, CategoryFilter, StatusBadge, EmptyState,
│                     # Toast, SocialIcons, LoadingSkeletons
├── pages/
│   ├── auth/         # Login, Signup, Onboarding
│   ├── student/      # Home, Clubs, ClubDetail, Recruit, Apply, Profile, Settings, Notifications
│   └── admin/        # Feed, Manage, ClubPreview, Stats
├── context/          # AuthContext, ThemeContext
├── data/             # clubs.ts (11 clubs), events.ts, recruitments.ts,
│                     # notifications.ts, users.ts, announcements.ts, types.ts
├── hooks/            # useClubs, useLocalStorage, useNotifications
└── lib/              # utils (cn, formatDate, daysUntil, getTimeOfDay)
```

## Built-in Data

`src/data/` holds the 11 GUC clubs and the feed posts, taken from the sources listed in
[`docs/research/app_data_sources.md`](docs/research/app_data_sources.md). Fields with no reliable
source (recruitment, leadership, contact email) are empty. Offline mode uses it directly;
`supabase/seed.sql` is generated from it.

## Brand Colours

| Token | Light | Job |
|-------|-------|-----|
| `--brand` (indigo) | `#4B2BEE` | Clubify itself: logo, navigation, primary buttons |
| `--accent` (lime) | `#C8F23A` | You: Join/Joined, your clubs |
| `--signal` (orange) | `#FF7A2F` | Happening now: Live/Today tags, closing-soon deadlines, badges (small pills and dots only) |

All tokens, with dark-mode values, are in `src/styles/tokens.css`.
