# Local Supabase

A small Supabase for development, built from Docker Hub images: Postgres,
Auth (GoTrue), the REST API (PostgREST), Storage (uploaded pictures), Mailpit (a
local inbox for Auth's emails) and an nginx gateway that serves Auth, the REST API
and Storage on one URL like a hosted project.

| What | Where |
|---|---|
| API URL (`SUPABASE_URL`) | `http://localhost:54321` |
| Postgres | `postgres://postgres:postgres@localhost:54322/postgres` |
| Mailpit (catches Auth emails) | `http://localhost:54324` |

```bash
npm run db:up      # start the containers
npm run db:reset   # (re)create the tables and load supabase/seed.sql
npm run db:down    # stop them (data is kept in a Docker volume)
```

`db:reset` wipes the `public` schema and all Auth users, then applies every
file in `supabase/migrations/` in order and loads `supabase/seed.sql`.

Uploaded pictures live in the public `pictures` bucket. Anyone with a picture's
link can view it; only the API server can add or delete one, after checking who
is asking and that the file is a JPG, PNG or WebP of at most 2 MB.

## Keys

These are Supabase's public local-development defaults. They only work with
this local stack. Never use them for a hosted project.

```
JWT secret:        super-secret-jwt-token-with-at-least-32-characters-long
anon key:          eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
service_role key:  eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU
```

## Using the Supabase CLI instead

`supabase/migrations/` and `supabase/seed.sql` follow the Supabase CLI layout,
so `npx supabase init` (once) and `npx supabase start` also work. The CLI
prints its own URL and keys; it uses port 54321 for the API as well.
