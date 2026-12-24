# Security fix plan (before Phase 2)

Fixes for the findings in [`00_repo_audit.md` §6](00_repo_audit.md#6-security-findings-ranked). Nothing here has been changed yet: this is the plan to approve.

## Why the database fixes matter even though the app uses its own API

The Express API talks to Supabase with the service-role key, which skips Row Level Security, and the frontend never calls Supabase directly (`src/lib/supabase.ts` is unused). But the Supabase URL and anon key are public by design. Anyone with a GUC account can sign in to Supabase Auth directly with their own password, get a Supabase token, and call PostgREST with it. RLS is the only thing that stops them there. That is how finding #1 works.

The good news is that tightening RLS **cannot break the app**: the API's service-role client isn't affected by RLS or by the column grants below.

## How the work will run

- Each step is one small change and one commit. I show you the diff before committing, as your rules ask.
- Database changes go in **new** migration files. Old migrations are not edited, so a database that already ran them upgrades cleanly.
- Everything runs against the **local** Supabase only (`npm run db:up` / `db:reset`). Nothing touches a remote or production database.
- Branch: I'll work on a local branch, `security-fixes`. This session can only push to `claude/practical-wozniak-YXzuv`, so approved commits get pushed there.
- **Proof for each fix:** a local-only script, `scripts/security-check.mjs`, signs in as the demo student through the public anon key and tries each attack. I run it before a fix (the attack works) and after (it's refused). It refuses to run unless the Supabase URL is `localhost`.

## Steps

### A. Database (new migrations)

| Step | Fixes | Change | Check after |
|---|---|---|---|
| A1 | #1 Critical, #2 High | **Profiles.** Users can no longer update `role`, `warnings`, `email`, `guc_id` or `profile_completion` themselves; only `name`, `nickname`, `bio`, `avatar_url`, `faculty` and `year` stay editable (column-level `GRANT UPDATE`, plus `WITH CHECK`). Replace `profiles_select_all` with "read your own row"; signed-out users read nothing. | Student's attempt to set `role = 'super_admin'` is refused; anon `select * from profiles` returns 0 rows. |
| A2 | #4 High | **Applications.** Inserts must have `status = 'pending'`, `reviewed_by` and `reviewed_at` empty, and a `club_id` that exists. Admin updates get a matching `WITH CHECK`. | Inserting an `accepted` application is refused; a normal apply still works. |
| A3 | #5 High | **Admin rights.** `is_club_admin()` checks only `club_admins` and `super_admin`, not `club_staff` (the public leadership board). All 11 club admins come from `club_admins`, so no real admin loses access. | A user added as staff is no longer treated as an admin. |
| A4 | #12, #13 Low | Pin `search_path` on `handle_new_user` and `is_club_member`. Revoke direct updates to `member_count`, `follower_count` and `rating` from signed-in users; the server and triggers still maintain them. | Function settings show `search_path=public`; an admin can't overwrite counters through PostgREST. |
| A5 | #7, #8, #10 Medium | **Private lists and members-only content.** Members, follows, RSVPs and interview bookings are readable only by the person themselves and that club's admins. Announcements for members and members-only newsletters need `is_club_member()`. Anonymous feedback requires being signed in, but still stores no user id. | Anon reads of follows/RSVPs return 0 rows; a non-member can't read a members-only post. |

### B. Server

| Step | Fixes | Change | Check after |
|---|---|---|---|
| B1 | #11 Medium | **Revocable refresh tokens.** Add `profiles.token_version` (not user-editable, per A1). It goes into the refresh token, and the number goes up on logout and password change, so old refresh tokens stop working. | An old refresh cookie gets 401 after logout. |
| B2 | #9 Medium | **Uploads.** The three upload routes only echo the file back and store nothing, and admins paste URLs instead. Turn them off (return 501, "not available yet") and remove disk storage until Supabase Storage is added in a later phase. | The routes return 501; nothing is written to `server/uploads/`. |
| B3 | #3 High | **Email verification.** Sign-up stops auto-confirming. The user gets a confirmation email and must click it before signing in. The app shows a "check your inbox" screen. **Needs decision 1.** | You can't sign in before confirming; after confirming, sign-in works. |

### C. Demo password (#6 High)

| Step | Change |
|---|---|
| C1 | Move the 12 demo Auth accounts out of `supabase/seed.sql` into a new local-only script, `scripts/create-demo-accounts.mjs`. It creates them through the Supabase Auth admin API, takes the password from a `DEMO_PASSWORD` variable you set in your shell (never committed), and refuses to run unless the Supabase URL is `localhost`. `seed.sql` keeps clubs, events and posts only, and the `club_admins` links are made by the script. |
| C2 | Remove `demo1234` from `Login.tsx`, `AuthContext.tsx`, `generate-seed.mjs` and the README. The README explains the new script instead. **Needs decision 2** for offline mode. |

### Not in this round

- **#14 (unused routes and Prisma scaffold).** I'll do this in the Phase 2 cleanup, since removing routes touches admin features (warnings) that Phase 2 rebuilds anyway.
- **Git history.** `demo1234` stays in past commits. It's a demo-only password that never protected anything real, and rewriting history is destructive, so I recommend leaving history alone and never using that password anywhere. See decision 3.

## Decisions needed

1. **Email verification (B3).** A hosted Supabase project needs an email sender (SMTP) for real confirmation emails, and you haven't picked hosting yet. Options:
   - (a) Build it now. To test it locally, I'd add a Mailpit container to `supabase/local/docker-compose.yml` and turn off `GOTRUE_MAILER_AUTOCONFIRM`; both are currently missing or on.
   - (b) Do it when hosting is chosen.

   I recommend (a): the code is the same either way, and only the SMTP settings wait.
2. **Offline demo mode (C2).** Offline mode is a local mock with no real accounts, so its password check protects nothing. Options:
   - (a) Accept any password in offline mode and show a small "Demo mode" label.
   - (b) Read the password from a `VITE_DEMO_PASSWORD` variable.

   I recommend (a).
3. **Git history.** Leave it as is (recommended), or rewrite it to remove `demo1234`. Rewriting needs a force push and breaks every existing clone.

## Order and size

A1 → A2 → A3 → C1 → C2 → A4 → A5 → B1 → B2 → B3, about 10 small commits. The Critical and High fixes come first. After the last step: `tsc -b`, `npm run build`, the security check script, and a local run of sign-in, follow, apply and admin review to confirm nothing in the app broke.
