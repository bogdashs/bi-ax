# AGENTS.md

`r1x.lol` is a Next.js 16 App Router link-in-bio app. A profile is a card at
`/<handle>` with links, a player, background media and cursor effects.
Accounts, profiles and sessions live in Postgres; uploaded media lives on the
server under `UPLOAD_DIR`.

## Commands

```bash
pnpm dev
pnpm typecheck   # tsc --noEmit
pnpm test        # node:test unit tests for the view token/IP/bot logic
pnpm build
pnpm db:dev      # embedded Postgres on 127.0.0.1:55432, data in .data/pg
pnpm db:generate # new migration from lib/db/schema.ts
pnpm db:migrate  # apply migrations
pnpm mail:dev    # dev SMTP sink on :1025 + viewer on :8025, mail in .data/mail
```

`pnpm dev` needs a database: keep `pnpm db:dev` running in another terminal
and put its URL in `.env.local` (copy `.env.example`). The embedded Postgres
is a dev convenience only; production uses a normal `DATABASE_URL`.

- `pnpm lint` is broken: it runs `next lint`, which Next 16 removed, and no
  ESLint dependency/config exists. Don't treat its failure as a code problem.
- There is no test suite or single-test command. Verify routes manually at `/`,
  `/login` → `/dashboard`, `/demo/<slug>`, and `/<handle>`.
- `pnpm start` runs but warns because `next.config.ts` sets
  `output: "standalone"`. For production use `node .next/standalone/server.js`;
  remember to copy `public/` and `.next/static/` into `.next/standalone/`
  (the build does not include them).
- `dev` and `start` preload `scripts/split-responses.cjs`. It splits large HTTP
  responses to work around a loopback TCP stall on this machine (responses
  over ~32 KB otherwise hang). Don't remove it unless large responses work
  without it; it is unrelated to app behavior.

## Deploy

`.github/workflows/deploy.yml` builds the standalone bundle and ships it to the
VDS over **one** SSH connection (`ControlMaster` + `StrictHostKeyChecking=
accept-new`, no separate `ssh-keyscan`). GitHub runners leave through a shared
NAT and the box drops a second connection from the same source within seconds,
so the upload and the restart ride the same socket — don't split them back into
separate steps. Some runners' egress ranges cannot open 22 at all, so a cheap
probe fails the job before the build instead of after it; the fix there is to
rerun the job until a runner with a working path picks it up. The workflow runs
`pnpm typecheck`, `pnpm test` and `pnpm build` before it touches the server; a
failure there means nothing is deployed.

## Data model (easy to get wrong)

- Accounts live in Postgres (`lib/db/schema.ts`): `users`, `profiles`,
  `sessions`. A profile is the whole editor payload in `profiles.data` (jsonb)
  plus its unique `handle`; `mergeProfile()` still backfills new fields.
- `localStorage["biax:profile:v1"]` is now only a device draft cache: demo mode
  reads it as the source of truth, an account editor mirrors the server profile
  into it so `/me` works, and `/dashboard` never loads it for a real account.
  On mount an account editor re-reads `GET /api/profile` (the dashboard RSC
  payload can be a stale router-cache copy after browser back) and offers to
  import a leftover local draft when it differs from the server copy.
  `saveProfileAction` calls `revalidatePath("/dashboard")` for the same reason.
- `/<handle>` is server-rendered from Postgres (`getProfileByHandle`). Do not
  add a localStorage fallback to `PublicProfile` — it would hide every real
  profile behind the visitor's own draft. `/me` is the local preview.
- Account uploads go to the server: `POST /api/upload` writes
  `<UPLOAD_DIR>/<userId>/<random>.<ext>` and the profile stores
  `/api/media/<userId>/<file>`, served by `app/api/media/[...path]/route.ts`
  with Range support. Files are random and immutable, so the route sets a
  one-year cache header; `DELETE` on the same URL is owner-only. An editor
  should call `uploadMedia()`/`deleteStoredMedia()` in `lib/media.ts`, never
  build the URL itself.
- The anonymous demo editor was removed: every upload belongs to an account and
  goes to the server. The editor still migrates any legacy `idb:<key>` ref
  (written by the old demo editor) to the server on mount and drops the local
  blob once the save lands. `useMediaSrc` resolves both forms.
- On a `localhost` origin `uploadMedia()` splits the file into 6 KB parts and
  posts them to `POST /api/upload/part` six at a time, then calls
  `POST /api/upload/assemble`. That is for the same loopback stall
  `scripts/split-responses.cjs` patches: local POSTs bigger than a few KB hang
  for minutes. The editor shows a percentage while it runs; real deployments
  upload in a single request. `saveUploadPart`/`finalizeUploadParts` in
  `lib/uploads.ts` keep the parts under `<UPLOAD_DIR>/<userId>/.parts` and join
  them in index order. A split upload is bounded twice: every slice must fit
  the declared `total`, and the index is capped at one per kilobyte (the real
  client sends 6 KB slices); `ACCOUNT_QUOTA_BYTES` caps the whole per-user
  folder, including abandoned parts. `POST /api/upload/part` and `/assemble`
  are rate-limited per account, and stale parts are swept on any slice, not
  only index 0.
- Any component reading localStorage/IndexedDB must be a client component and
  render a loading state before hydration (see `MyProfile`).
- Seeded demos (`mila`, `kai`, `nova`, `rio`, `juno` in `lib/demos.ts`) always
  win over both Postgres and saved drafts. Don't add a fallback that lets a
  stored profile shadow a demo. They are reachable at `/demo/<slug>` only: the
  landing renders real rows and must not put staged demo profiles back on it.
- The landing feed is `getRecentPublicProfiles()` in `lib/db/queries.ts` (bans
  filtered in SQL, active pauses via `pauseActive()`, only the jsonb fields the
  tile needs) rendered by `components/live-profiles.tsx`. With no rows it shows
  an empty state — never placeholder people or invented view counts.
- Load saved JSON through `mergeProfile()` in `lib/profile.ts` (editor and
  public profile do this). It backfills new `BiaProfile` fields for older
  localStorage payloads; a raw cast can leave them `undefined`.
- `profile.views` counts **unique visitors per profile per rolling 24 hours**:
  the public page POSTs to `/api/views/<handle>` after it has been visible for
  `VIEW_DWELL_MS` and only with a random per-render token the render signed
  (`createViewToken()`). The token hash is the row's durable replay key; the
  24-hour dedupe key is a salted IP + coarse UA-family hash (`visitorHashFor()`)
  in an in-memory TTL cache, never in Postgres. A reload from the same IP +
  browser family does not add a view; a different client or a later visit does.
- Accepted views are appended to `lib/view-buffer.ts`; a 15-second timer
  flushes them in batches. Profile flushes insert the `profile_views` rows and
  do `views = views + inserted` in one transaction; demo flushes batch-insert
  rows and invalidate the demo count cache. The API returns `{counted}` and the
  client adds 1 optimistically; the page render adds buffered deltas to the DB
  total via `pendingProfileViews()`/`pendingDemoViews()`. Do not add a direct
  `UPDATE profiles` on the request path.
- `networkPrefix()`/`clientIp()` are used for rate limits (1200/min per network
  + handle, 300/min per IP); `isBot()` handles user agents. The IP parser
  handles IPv4, bracketed/ported addresses, IPv4-mapped IPv6 and compressed
  IPv6; invalid values collapse into one bucket. The Next port must stay on
  loopback: `clientIp()` only filters headers, it cannot prove a proxy
  overwrote them. `TRUSTED_IP_HEADER` is the only source when set; otherwise
  `x-real-ip`, then the right-most `X-Forwarded-For` hop. The left-most XFF
  entry is client-supplied and must never key a limit. Bots (a missing UA
  counts as a bot), link unfurlers, prefetches, paused pages and the owner do
  not increment. Seeded demos use the same buffer in `demo_views`; their total
  is a 10 s in-process `count(*)` cache plus buffered deltas because there is no
  counter column. `lib/demos.ts` stores no view numbers. There is no local boost
  (`lib/views.ts` was removed).
- Badges in `lib/badges.ts` are derived from the profile, not stored; only
  `pinnedBadges` is persisted. Add new achievements there.
- The shop (`/shop`) sells one permanent unlock and `r1x pro`, and it is still
  a demo: no money moves. `SHOP_DEMO_CHECKOUT=0` turns the buttons off in
  production without touching the UI markup; the server actions refuse too.
  Paid state is `profiles.data.proUntil` (ISO), server-owned like
  `brandingRemoved`, so an editor draft cannot grant itself a subscription.
  "Active" is `proUntil > now`, evaluated on read — no cron, and no stored
  boolean to drift. Renewals extend from `max(now, proUntil)` in one SQL
  statement, so two clicks cannot lose days. A lapsed period deletes nothing:
  the badge and the extra pinned slots just stop rendering.
- Pro also raises the disk bounds: `PRO_ACCOUNT_QUOTA_BYTES` (3 GiB vs 1) and
  `PRO_ACCOUNT_QUOTA_FILES` (100k vs 50k) in `lib/uploads.ts`, plus the
  per-file `proMb` ceilings. Upload routes resolve pro once with
  `proForUser()` and pass it down; the quota itself stays enforced server-side
  in `assertQuota`, never by the editor's numbers.
- `/pricing` is the public price list: no auth, indexable, and it reads the
  same `PRO_PLANS` as the shop, so the numbers cannot drift. It exists because
  a payment provider's review needs visible tariffs, and the shop is behind a
  login. Keep it in the sitemap and linked from the header and footer.
- The `supporter` badge is `tier: "epic"`, deliberately not `manualBadge()`
  (which hardcodes `special` and would sell the blue check). `pinnedBadgeLimit()`
  is 4, or 6 while pro is active; pins beyond the limit stay stored.
- Page stats (`/dashboard/stats`) read `profile_views` grouped by `viewed_on`,
  which is one row per counted visitor per rolling 24 hours. The token hash
  carries no network, device or country, so day counts are the only cut the
  schema supports — do not promise device or country breakdowns without a
  migration.
- `/offer` is the public offer for the paid tier. Like the other legal pages it
  is Russian-only, `noindex`, and listed in `components/legal-page.tsx`. It must
  keep saying that there is no auto-renewal while that is true.
- UI language lives in the `biax_locale` cookie (`lib/i18n.ts`): English is the
  source language and the default, Russian is an override. The cookie value
  `auto` (and no cookie at all) follows the browser's `Accept-Language`, so a
  first visit is already in the visitor's language. Server components use
  `getTr()`, client components `useTr()`.
- Language and theme are chosen from one gear-triggered drawer
  (`components/preferences.tsx`); it portals to `document.body` because the
  header's `backdrop-filter` would otherwise become the drawer's containing
  block. `data-theme` on `<html>` is `black` by default — pure black, easiest
  on OLED — and `night` is the opt-in blue variant (cookie/localStorage
  `biax:theme`). `THEME_INIT_SCRIPT` applies the stored value before paint, so a
  first visit never flashes the wrong background.

## Moderation

- Two roles: the operator (`ADMIN_EMAILS` + the env password) and curators
  (`users.role = 'curator'`, granted from `/admin`). `/mod` is the curator
  panel and is shared with the admin; `/admin` stays admin-only.
- Users own pages (`profiles`). Roles and the audit trail are server-side:
  every panel action re-checks the role, hiding buttons is not access control.
- A curator may pause a page for 24 hours (`suspend_until`), never ban it.
  Pausing the same page twice within 24 hours automatically becomes a
  `ban_requests` row for the admin instead. Curators cannot lift an
  indefinite admin pause (`suspend_until IS NULL`).
- An elapsed pause is simply inactive: `pauseActive()` in `lib/moderation.ts`
  is the only check public pages and the media route should use. Do not write
  a cron job for it.
- The blue check is gated by admin-issued `teamTags` in `profiles.data` (like
  `grantedBadges`, server-owned and preserved by `saveProfileForUser`) **or** by
  any granted badge whose tier is `special` (creator, admin, team, beta) —
  `hasVerification()` in `lib/badges.ts` is the one check both the card and the
  editor use. The check is on by default for anyone holding either: `hideVerified`
  defaults to false, and the editor toggle is how the owner hides it (the admin
  still controls the grant itself; the old `showVerified` field is ignored).
  Hover or focus shows a tooltip portaled to `document.body` (a child bubble
  would be clipped by the card's `overflow-hidden`) that calls the owner an
  official r1x.lol representative.
- `moderation_log` is append-only: actor, target, reason, a snapshot of the
  page at pause time, and `acknowledged_at` for the admin inbox. Admin actions
  are written pre-acknowledged; curator actions show up as "needs your call".
- `profiles.views_bonus` (exposed as `handleBonus` in Drizzle) is a one-time
  +15 address-slot perk a curator can take for their own page. It only raises
  the `MAX_HANDLES` limit — it is never added to `profiles.views`, so counters
  stay honest.

## Auth

- Sessions are HttpOnly cookie `biax_session`; the DB stores only its SHA-256.
  `getSessionUser()` is request-cached, `createSession`/`destroySession` live in
  `lib/auth/session.ts`, login/register actions in `lib/auth/actions.ts`.
- Passwords use argon2id (`@node-rs/argon2`). `/api/username` is the live check;
  it is advisory — `saveProfileAction` and `registerAction` re-check, and
  `profiles.handle` is unique.
- Email delivery is controlled by `EMAIL_MODE` in `lib/mail/config.ts`:
  `off` (registration requires one of the operator-issued `BETA_CODES`, no
  mail), `smtp` (random code hashed into `email_codes`, sent through `SMTP_*`),
  `guest` (no code step). Development defaults to `off`; production defaults to
  `smtp` and fails closed without SMTP. An empty `BETA_CODES` closes
  registration in `off` mode. `lib/auth/email-codes.ts` owns
  generation/verification (10 min, five attempts); `pnpm mail:dev` is a local
  SMTP sink plus viewer on `:8025`. `users.email_verified` is true only when a
  real SMTP code was used.
- There is no anonymous auth: `/dashboard` requires a real session. The old
  `biax_demo` cookie is gone; `/api/logout` still deletes it from devices that
  have one.
- `/admin` has two factors: the account email must be in `ADMIN_EMAILS`, then
  the unlock form checks a scrypt hash in `ADMIN_PASSWORD_HASH` (project env
  only). Generate it with `pnpm admin:password "…" --write` and restart.
  Server actions re-check both, so the UI is not the boundary.
- Abuse reports avoid hydration: the profile button is a plain link to
  `/report/<handle>`, and that page posts form-encoded to `/api/report`
  (JSON clients still get JSON). Keep it a plain HTML form — the only script on
  it is the SmartCaptcha widget, which writes its token into the enclosing form
  as `smart-token`; the route verifies that token with `verifyCaptcha()`.
- Registration uses Yandex SmartCaptcha when
  `NEXT_PUBLIC_SMARTCAPTCHA_SITEKEY` and `SMARTCAPTCHA_SERVER_KEY` are set.
  Without keys it is skipped in development and fails closed in production.
  A token is single-use, so the auth actions return `captchaUsed` and the forms
  pass `resetSignal` to `SmartCaptcha`; a failed login/registration shows a
  fresh challenge instead of a solved-but-dead widget. Auth fields are
  controlled because React 19 clears uncontrolled ones after a form action.
  `requestCodeAction` is captcha-gated too (a code mail is the one action a
  bot could otherwise use to mail-bomb an address), and the report route checks
  the token before writing a report. The step that submits the emailed code is
  the exception: `registerAction` skips the captcha in `smtp` mode because the
  code was just checked in the same request and already proves the address.
  Guest signup and the shared beta code still verify a token. `verifyCaptcha()`
  has an 8 s timeout so a slow provider cannot pin an auth request open.
- `/api/logout` is POST-only (a GET that destroys a session is CSRF-able) and
  every caller is a small `<form method="post">`. `requestOrigin()` uses
  `APP_URL` first and never `X-Forwarded-Host`, which nothing on the box sets.
- `next.config.ts` adds HSTS, nosniff, XFO, Referrer-Policy,
  Permissions-Policy and (production only) a CSP that allows the inline theme
  and cookie scripts, remote owner media, and the SmartCaptcha origins.
  `poweredByHeader` is off. The views HMAC falls back to a random per-process
  secret when `VIEW_HASH_SALT`/the captcha key are empty.

## Routing trap

`app/[handle]/page.tsx` catches every single-segment root URL, and an explicit
route wins over it. Any new top-level route (for example
`app/pricing/page.tsx`) must also be added to `RESERVED_USERNAMES` in
`lib/username.ts` — otherwise a user can claim a name whose page is shadowed by
the route. Seeded demo handles are reserved there too.

- Username validation is in `lib/username.ts`; it also rejects non-ASCII and
  `--`. `isUsernameTaken` is a stub to be replaced by a DB lookup.
- Next 16 passes `params`/`searchParams` as Promises; `await` them in pages and
  metadata (existing routes do).
- `/demo/[slug]` is statically generated from `DEMOS` via
  `generateStaticParams`; adding a demo object adds a route.
- `@/*` maps to the repo root, not `src/`.

## Styling & UI

- Do not add all-caps word labels anywhere. Tier tags, status chips and micro
  labels read as `common`, not `COMMON`; wide tracking on a word looks like a
  placeholder and the owner has explicitly rejected it. Uppercase is fine only
  for things that are not words, like the `16+` rating or an `URGENT` email
  subject in help text. The old `uppercase` mono captions inside the card
  layouts were removed for the same reason — don't bring them back.
- Tailwind v4 is CSS-first: tokens live in `@theme` in `app/globals.css`; there
  is no `tailwind.config.*`. Use the existing oklch tokens (`bg`, `ink`,
  `muted`, `faint`, `line`, `accent`, `cyan`, `ok`, `err`) and utilities
  `.glass`, `.glass-soft`, `.grad-text`, `.grad-brand`, `.shine`, `.reveal`.
- Card layouts are the `layout === "…"` branches in
  `components/profile-card.tsx`; every one of them draws inside one centred
  card. `wall` and `rail` are the exception: `isSpreadLayout()` makes the shell
  drop its surface and `ProfileStage` give them a 1000px floor, so they are
  built from detached panels across the page. `text` also drops the surface
  (`isBareLayout()`) but keeps the card width: it draws no panels at all, only
  words and links. Add a layout to `LAYOUTS`, to `NATIVE_LINKS`, to
  `LayoutPreview` in the editor, and to i18n.
- Fonts are wired in `app/layout.tsx`: Nunito body, Fredoka display, JetBrains
  Mono. README says "Unbounded" — that is stale.
- The brand lockup is the sail mark `public/brand/mark.png` (transparent PNG cut
  from the owner's `brend/` source) plus the wordmark, both rendered by
  `components/brand-mark.tsx`; the favicon is `app/icon.png`. Replace the
  files, not the component.
- Brand glyphs come from Simple Icons, UI icons from Lucide
  (`components/link-icon.tsx`). New icon names must be added to `IconName` in
  `lib/demos.ts` and to the maps there.
- `Reveal` and `CountUp` honor `prefers-reduced-motion`; keep new motion
  respecting it too.
- Audio-reactive visuals read the `--bx-level` CSS variable (0–1) that
  `lib/audio-level.ts` writes to `<html>`. It only attaches to same-origin or
  blob audio — turning a cross-origin `<audio>` into a `MediaElementSource`
  would silence it. The waveform bars read the spectrum directly from
  `readSpectrum()`.
- Link hover previews render through a portal to `document.body`, because the
  card is `overflow-hidden` and tilts with a transform (both would clip or
  misplace a `position: fixed` child). The same `onPointerMove` handler also
  drives tilt and magnetic links.
- The animated card border needs the `@property --card-border-angle` definition
  and the `mask-composite` border trick in `app/globals.css`; keep them
  together.
- Upload limits and allowed extensions live in `lib/media-kinds.ts` — one
  source for the editor and the upload route. Each kind has a `maxMb` and a
  `proMb`; `maxUploadMb(kind, pro)` is what both sides call, so the browser
  never promises more than the server accepts (images 15/30, video 50/100,
  audio 25/50, fonts 5/10). `lib/profile.ts` (`MAX_UPLOAD_MB`, `MAX_VIDEO_MB`),
  `lib/audio.ts` (`MAX_AUDIO_MB`) and `lib/fonts.ts` (`MAX_FONT_MB`) still
  re-export the free ceilings. Pro status for a user id comes from
  `proForUser()` in `lib/entitlements.ts` (30 s in-process cache; the shop
  clears it on purchase). Replacing/clearing an upload deletes the old file
  (server or IndexedDB); preserve that cleanup.
- Uploaded fonts are stored like other media (a server URL or `idb:<key>`) and
  loaded through `useCustomFont` / `FontFace`; don't set a custom family
  without loading it.
- The player resolves uploaded audio through `useMediaSrc` before creating the
  `<audio>` element. Autoplay is gated: `PlayerGate` fires
  `AUDIO_ENTER_EVENT` and `PlayerGateContext` stops players from starting
  before that click.

## Local notes

- `.tmp/` is gitignored scratch space for screenshots and logs; `.next/` is
  build output. Don't commit either.
- `next.config.ts` sets `devIndicators: false` — the Next dev badge is
  intentionally hidden; don't re-enable it.
- Demo media in `public/media/` (`bg-night.mp4`, `demo-track.mp3`) is referenced
  by `VIDEO_PRESET` / `TRACK_PRESET`; don't remove it without updating those.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
