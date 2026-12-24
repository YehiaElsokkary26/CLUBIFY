# Clubify: club research, database, Instagram sync, legal and launch readiness

> **How to use:** save this file in the repo as `docs/prompts/CLUBIFY_RESEARCH_AND_READINESS.md` and save the club sheet (without passwords) as `data/club_info.csv`. Then tell Claude Code:
> `Read docs/prompts/CLUBIFY_RESEARCH_AND_READINESS.md and do Phase 0 only. Stop at the checkpoint.`
> After that, run one phase per message.

---

## 1. Your role

Work as a senior full-stack and mobile developer, a code and security auditor, a product designer, and a researcher and marketer who knows university student culture. Each phase says which of these roles leads.

You are working on **Clubify**. This is an existing project, so read before you write.

## 2. What Clubify is (from the product brief)

- A phone app for students at the **German University in Cairo (GUC)**. Tagline: "Every GUC club, in your pocket" / "Your GUC Student Hub".
- **Problem:** to find clubs today, students follow Instagram pages, join WhatsApp groups and fill in Google Forms, one club at a time. They hear about events after they happen and miss recruitment deadlines.
- **Students** browse a Pinterest-style feed (events, club news, recruiting clubs, suggested clubs, with a **Today** tag), open event details (I'm going, Add to calendar), visit club pages (story, members, events, socials, Follow), apply to a committee, and track joined clubs, attended events and saved items on their profile. A **Recruit** tab lists every open call, sorted by deadline. Notifications cover new posts from followed clubs and recruitments that are about to close.
- **Club officers** sign in with an admin account that is **scoped to their own club only**. They can post news with a feed preview, add or remove events, set "Club of the Week", update socials, and view stats (members, applications, open recruitments).
- **Design system:** indigo means Clubify (buttons, links, headings). Lime means "you" (joined, saved). Orange means "now" (today, closing soon) and is used sparingly. The app has a dark mode and a map-pin logo with a C cut out.
- **Roadmap:** Club Match quiz, Campus Live Map, QR check-in, Club Passport badges, anonymous Ask a Member, recruitment tracker, collab events, "Your GUC Week" weekly story, Find a friend going.
- **Product goals for this work:**
  1. Put full, accurate, useful information about every club in one app.
  2. Make the app appealing to new students and to existing club members who want something new.
  3. Help every student land in a club that actually fits them, and build real communities.

## 3. Inputs

- `data/club_info.csv` has 11 clubs with these columns: name, Instagram link, description, genre, committees, member count and admin username. The admin passwords were removed on purpose, so never ask for them or recreate them.
- The existing codebase, which you must inspect: frontend, backend, Supabase schema and migrations, seed files, and any design system files. The project notes say there are about 17 tables and seed data for 11 clubs, but verify that yourself.

**Known problems in the sheet. Confirm them and report them; don't silently "fix" them:**
- **INNOVATORS** has no Instagram link, genre or committees. Find the official account and confirm it with me before using it.
- **INSIDER**'s description is a copy-paste of INNOVATORS's (cars and motorsports). Its genre says Documentation / Media / Journalism, so the description is almost certainly wrong. Rewrite it from your research.
- **MUN**'s "committees" (General Assembly, Security Council, ECOSOC) are simulated UN committees, not the club's internal teams (HR, PR, media and so on). The data model needs to tell these apart.
- **ATHAR, AYB, IEEE, INSIDER, CURA and VGS** list no committees.
- The genres are free text with typos ("Technica", "muisc", "sifferent") and use mixed separators. The member counts are ranges, some written with an en dash and some with a hyphen.

## 4. Ground rules (always apply)

1. **Phases 0 to 5 are read, research and write-docs only.** Don't change application code, schema or config until I approve a phase's plan. When I approve, work on a new git branch, keep each change small, and show me the diff before you commit.
2. **Don't touch files outside the scope of the current step.** That means no drive-by refactors, no reformatting of unrelated files, and no dependency upgrades unless I ask.
3. **Secrets:** never commit credentials, tokens or passwords. Club admin accounts must be created through Supabase Auth (an invite or magic link, or a temporary password the officer resets on first login). They must **never** be stored in a table or seed file. If you find any plaintext password anywhere in the repo or git history, flag it right away.
4. **Never run migrations, seeds or destructive commands against a remote or production database.** Use local or staging only, and ask me first.
5. **Research honesty:** every fact about a club needs a source URL and a confidence level (high, medium or low). If you can't find something, write `Not found`. Never guess dates, numbers or names. Keep what a club *says* separate from what you *infer*.
6. **Instagram access rules** (Meta's terms forbid automated collection of Instagram data without permission):
   - Do the research by **viewing pages in a real browser at a human pace**, one club at a time, using the browser tool you have (Claude in Chrome or Playwright MCP). If you have no browser tool, stop and tell me how to enable one.
   - I log into Instagram myself. You never type my credentials.
   - Don't write scripts that loop over profiles, call Instagram's private endpoints, or bulk-download media. Screenshots are internal reference only. Save them under `docs/research/screenshots/<club>/`, make sure that folder is git-ignored, and never ship them in the app.
   - If you hit a login wall, a CAPTCHA or a "suspicious activity" screen, **stop and tell me**. Don't try to get around it.
   - Cross-check facts against other public sources with web search: Facebook pages, LinkedIn, Linktree, GUC websites, news coverage, and IEEE or TEDx official listings.
7. **Checkpoints:** at the end of each phase, give me a short summary and the files you created, and list any decisions you need from me. Then stop.

---

## Phase 0: repo audit (lead: code auditor). Read-only.

Produce `docs/audit/00_repo_audit.md` covering:
- The stack as it actually is: the mobile framework (Expo or React Native, or a web PWA?), frontend, backend (Node/Express), Supabase usage (Auth, Storage, Realtime, Edge Functions, pg_cron), hosting and CI.
- A folder map with the purpose of each top-level directory.
- The **current database schema**: every table, its columns, keys and relations, and its RLS policies (or the lack of them). Include a Mermaid ER diagram.
- What the seed data contains, compared with `data/club_info.csv`.
- How auth and roles currently work (student, club officer, super admin), and whether "officers can only edit their own club" is enforced **in the database (RLS)** and not just in the UI.
- Security findings: secrets, missing RLS, service keys exposed to the client, input validation and file upload handling. Rank them by severity.
- Which brief features are done, partly done or missing.

**Checkpoint.**

---

## Phase 1: club research (lead: researcher and marketer)

For **each** of the 11 clubs, create `docs/research/clubs/<club-slug>.md` using this template:

```
# <Club name>  (researched as of <date>)
## Snapshot
Handle, followers, post count, bio text, link-in-bio, founded year (if stated), other socials.
## Summary
3 to 4 sentences in plain, casual language a first-year student would read.
## What they actually do
Recurring activities, flagship events, competitions, workshops, trips, charity work.
## Events and trips timeline
| Event / trip | Type | Event date | Posted on | Location | Source URL | Confidence |
(Record the EVENT date separately from the POST date. If only the post date is known, say so.)
Go back at least 12 months, or as far as the profile goes.
## Latest activity
The 1 to 3 most recent events or posts, with dates. Is the club active this semester? (yes, no or unclear)
## Genre fit
How the activities match the genre in the sheet. Suggest a corrected genre and tags.
## Who should join
- Majors or faculties that fit naturally, and the skills they'll use or build
- Personality and vibe (competitive, creative, social, service-minded, technical...)
- Estimated time commitment, and how intense it gets around their peak events
- Who it's probably NOT for (honest, not mean)
## Recruitment pattern
When they usually recruit (months), how (form, interview, tasks), and the committees that really exist.
## Brand and content style
Colors, tone and content mix (reels, carousels, stories). Which visuals would make the best Clubify cover and card.
## App copy (casual, student voice, not corporate)
- One-line hook (max 12 words)
- 3 "why join" bullets
- A 2-sentence "About" for the club page
## Corrections to our sheet
## Questions to ask the club's admins
## Sources
```

Also produce:
- `docs/research/clubs.research.json` with one object per club. Its fields are: `slug, name, instagram_handle, verified_handle (bool), summary, about_short, hook, why_join[], genre_primary, tags[], committees[] {name, description, kind: "internal_team"|"simulation_committee"|"project_team"}, member_count_min, member_count_max, active_this_semester, recruitment_months[], time_commitment {level: low|medium|high, notes}, ideal_member {majors[], skills[], traits[]}, events[] {title, type, event_date, event_date_precision: day|month|unknown, post_date, location, source_url, confidence}, latest_activity_date, sources[]`. Validate it against a JSON Schema that you write to `docs/research/clubs.schema.json`.
- `docs/research/00_cross_club_overview.md` covering:
  - A comparison matrix of the clubs by genre, time commitment, vibe, recruitment season and size.
  - A **tag taxonomy** (around 20 to 30 tags) that replaces the free-text genres.
  - Gaps: kinds of students who have no club that fits them.
  - A first draft of the **Club Match quiz**: 8 to 10 questions, each answer mapped to tags with weights, and a few test personas showing which clubs each would get.
  - Marketing insights: what makes each club's content get engagement, and what Clubify should copy in its own feed cards.

**Checkpoint.** I'll review the research and correct anything before it goes near the database.

---

## Phase 2: database gap analysis and plan (lead: senior developer and DBA)

Compare the current schema (Phase 0) with what the brief, the roadmap and the research need. Write `docs/db/02_schema_plan.md` covering:
- **The target schema** as a Mermaid ER diagram. For every table: its purpose, its columns with types, constraints, indexes and RLS policy, and whether it already **exists**, needs **changes** or is **new**. Cover at least:
  - profiles (GUC email, major, year, privacy settings) and roles
  - clubs, club_socials, club_tags and the tags taxonomy
  - committees (with `kind`) and club memberships (role: member, officer, head)
  - club_admins, linking auth users to a club scope
  - events, rsvps or saves, attendance (ready for QR check-in later)
  - posts/news, and source = `manual` | `instagram`
  - recruitments (open and close dates, committees, slots), applications, and application_status_history (for the recruitment tracker)
  - follows and saved items
  - notifications and device push tokens
  - instagram_connections (tokens **encrypted**, expiry, last_synced_at, status) and ig_media (ingested posts)
  - newsletters and newsletter_items, with a draft, approved, sent workflow
  - quiz_questions, quiz_answers and match results
  - reports and blocks (user-generated content moderation), and an audit_log
  - legal_consents (which version of the terms and privacy policy a user accepted, and when), and data/account deletion requests
- **RLS rules in plain words and in SQL:** students read public data and write only their own rows. Officers write only their own club's rows. Super admins have full access. Service-role keys are never used on the client.
- **The migration plan:** an ordered list of migrations, each one reversible where possible, with a note on what existing data it affects.
- **The seed plan:** seed from the reviewed `clubs.research.json`, never straight from the raw CSV, plus test users for every role (see Phase 5).
- **The questions I need to answer** before this can be built.

**Checkpoint.** Don't write any migration until I approve.

---

## Phase 3: Instagram sync and newsletters, design only (lead: architect)

Write `docs/integrations/03_instagram_sync.md`. Check current Meta documentation as you write it. **These are the facts as of Dec 2026; re-verify them:**
- The legitimate route is the **Instagram API with Instagram Login (Business Login for Instagram)**. Each club's account has to be a **professional account** (Business or Creator), and an officer connects it once by OAuth inside the officer dashboard. Read media through `GET /<IG_USER_ID>/media` with fields such as `id, caption, media_type, media_url, thumbnail_url, permalink, timestamp, children`.
- **Instagram webhooks have no "new post published" event.** The available fields cover comments, mentions, messages, story insights and similar. Detecting new posts therefore needs **scheduled polling**, for example a Supabase Edge Function on pg_cron every 15 to 30 minutes that only fetches media newer than `last_synced_at`. A `mentions` or `comments` webhook is optional.
- Long-lived tokens expire, so design token refresh, expiry alerts to officers, and a "reconnect Instagram" flow.
- Accessing other people's accounts needs Meta **App Review** and a business-verified Meta app. Plan for a privacy policy URL, a data deletion callback or instructions URL, and a screencast for review.
- The Business Discovery API (read another professional account's public media) is a possible fallback for clubs that haven't connected yet. Assess whether it's worth it.
- **Never scrape Instagram in production.**

The design must cover:
1. **The data flow:** IG post → ingest → `ig_media` → classify it (event announcement, recruitment call, recap, general) → a suggested Clubify item (event, recruitment or news) **as a draft the club officer approves**. Nothing auto-publishes without approval in v1.
2. **Extraction:** use an LLM to pull the event title, date, time, location, deadline and committees from captions, as structured JSON with confidence scores. Anything with low confidence gets flagged for the officer. Never invent missing fields.
3. **Media:** store or proxy images in a way that respects the club's rights (see Phase 4), and handle expiring media URLs.
4. **Newsletters ("Your GUC Week"):** a weekly digest generated from approved items. It needs a template, a tone guide (casual and student-friendly), links back to the original posts, a draft → super-admin review → send workflow, delivery channels (in-app story, push, optional email) and unsubscribe controls.
5. **Failure modes:** expired tokens, rate limits, a deleted post, an edited caption, duplicates, a club that switches back to a personal account.
6. **Cost and effort estimates**, and a phased rollout: start with 2 or 3 pilot clubs.

**Checkpoint.**

---

## Phase 4: terms, privacy and policies, drafts only (lead: product and compliance)

Write `docs/legal/04_legal_checklist.md` and DRAFT documents in `docs/legal/drafts/`. Put this at the top of each: **"DRAFT, not legal advice, to be reviewed by a qualified Egyptian lawyer before launch."**

Cover:
- **Egypt's Personal Data Protection Law (Law No. 151/2020) and its Executive Regulations (Decree 816/2025).** The regulations were issued in November 2025 with a one-year grace period, so assume the law is now fully in force, and verify that. Find out what applies to Clubify: consent, purpose limitation, retention, data subject rights and how to handle requests, breach notification, any licensing or registration with the Personal Data Protection Center, rules on **cross-border transfers** (Supabase and other vendors probably host data outside Egypt), and extra rules for **children's data** (some first-year students may be under 18).
- **Terms of Use:** eligibility (GUC students and email verification), accounts, acceptable use, user content, suspension, liability, changes to the terms, governing law (Egypt).
- **Privacy Policy:** what data you collect (profile, major, year, follows, RSVPs, applications, device tokens, analytics), why, legal basis, retention, sharing (club officers see applicants' data, so spell out exactly what they see), vendors, user rights, contact.
- **Community Guidelines** and **content moderation**: reporting, blocking, removing content, how anonymous "Ask a Member" stays safe. App Store guideline 1.2 requires user-generated content apps to offer filtering, reporting and blocking, plus a published contact.
- **Club Officer Agreement:** officers only post their own club's content, give Clubify a license to show the club's posts, photos and logo, consent to the Instagram connection, handle applicant data responsibly, and hand over access when they step down.
- **Instagram and Meta disclosures:** what you read from Instagram, how long you keep it, and the data deletion URL.
- **App store requirements:** Apple's privacy "nutrition label" and Google Play's Data safety form, **in-app account deletion** (Apple requires it), and a support URL.
- **GUC relationship:** written permission to use the GUC name, logos and clubs' logos, or an "independent student project, not officially affiliated" disclaimer. Note which one we need to get.
- A **consent UX:** where in onboarding the user accepts each document, how versioning works (the `legal_consents` table), and the notification and marketing opt-ins.

**Checkpoint.**

---

## Phase 5: launch and testing readiness (lead: QA and DevOps)

Write `docs/launch/05_readiness.md`:
- A **gap list, ranked by priority (must-have for beta, then for public launch, then later)**, covering everything still needed for the app to work end to end, using the Phase 0 findings.
- **Environments:** local, staging and production Supabase projects, env var management, and how secrets are stored.
- **Test accounts:** 1 super admin, 1 officer per club (created through Supabase Auth invites, with credentials shared outside the repo), and 5 students with different majors and years.
- A **test plan** organized by role, with user journeys from the brief (discover → event details → follow club → apply → track; officer posts news → appears in feed; recruitment closing → notification; Instagram post → draft → approve → appears). Include edge cases, RLS "try to edit another club" tests, dark mode, small screens, slow network and accessibility basics.
- **Automated tests:** what to unit test, integration test (especially RLS policies) and end-to-end test, and the tools that fit our stack.
- **Monitoring:** crash and error reporting, basic product analytics (with consent), uptime checks for the sync jobs.
- **Beta logistics:** TestFlight and Google Play internal testing (or a PWA link), an in-app feedback channel, a bug triage template, and success metrics for the beta (activation, follows per user, applications submitted, weekly returning users).
- **Officer onboarding:** a one-page guide and a short checklist for each club (convert to a professional Instagram account, connect it, verify the club page, publish the first event).

**Final checkpoint.** Summarize everything in `docs/00_SUMMARY.md`: what exists, what's missing, the decisions I need to make, and a suggested build order for the next sprints.
