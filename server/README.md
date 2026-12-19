# Clubify Server

Node.js + Express backend for the Clubify university student activities app.

## Setup

```bash
cd server
npm install
node server.js
```

Copy the example env and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your Supabase URL and service role key, then restart. The server
refuses to start if a required setting is missing. For a local database, see
"Connect the database" in the main README.

## Development (auto-reload)

```bash
npm run dev
```

## API Base URL

```
http://localhost:5000/api
```

## Endpoints used by the app

All responses are `{ success, data }` or `{ success: false, message }`.

| Method & path | Who | What |
|---|---|---|
| `GET /api/bootstrap` | anyone | clubs (with committees, events, leadership), events, interview slots, and the caller's applications (students: their own; admins: their club's) |
| `POST /api/auth/register` · `login` · `logout` · `refresh` | anyone | GUC email sign-up / sign-in; refresh token in an httpOnly cookie |
| `GET` / `PATCH /api/auth/me` | signed in | read / update your profile |
| `GET /api/clubs`, `GET /api/clubs/:idOrSlug` | anyone | clubs in app shape |
| `POST` / `DELETE /api/clubs/:id/follow` | signed in | follow / unfollow |
| `PATCH /api/clubs/:id`, `PATCH /api/clubs/:id/recruiting` | that club's admins | edit club details |
| `POST` / `PATCH` / `DELETE /api/clubs/:id/events[/:eventId]` | that club's admins | manage events |
| `GET /api/clubs/:id/slots`, `POST` / `DELETE /api/clubs/:id/slots[/:slotId]` | anyone / that club's admins | interview slots |
| `POST /api/applications/club/:clubId` | students | apply to a committee |
| `POST /api/applications/:id/select-slot` | the applicant | book an interview slot (atomic) |
| `PATCH /api/applications/:id/status` | that club's admins | accept / reject |
| `GET /api/applications/my`, `GET /api/applications/club/:clubId` | applicant / that club's admins | list applications |

The older `/api/volunteer`, `/api/notifications`, `/api/users`, `/api/admin`, `/api/upload`
and `/api/feed` routes are still mounted but were written against tables that are not in
the schema yet, so they will return errors until they are updated.

## Architecture

```
server/
  src/
    config/      supabase, cors, multer, mailer, env
    middleware/  auth, requireRole, requireClubAdmin, validate, errorHandler, notFound
    routes/      Express routers (one file per domain)
    controllers/ request/response handlers
    services/    business logic (Supabase queries)
    validators/  express-validator rule sets
    utils/       jwt, response and error helpers, row <-> app-shape mappers
    uploads/     file upload destination (contents gitignored)
  app.js         Express app wiring
  server.js      entry point
```

## Notes

- The server uses the Supabase service role, which bypasses row-level security, so each route checks permissions itself (`requireClubAdmin`, `requireRole`).
- `SUPABASE_SERVICE_ROLE_KEY` is a server-side secret — never expose it to the frontend.
- Refresh tokens are stored in httpOnly cookies; access tokens are returned in the response body and stored client-side.
