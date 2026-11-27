# AGENTS.md

`bi.ax` is a Next.js 16 App Router link-in-bio app. A profile is a card at
`/<handle>` with links, a player, background media and cursor effects. There is
no backend, database or real auth yet; all profile state is device-local.

## Commands

```bash
pnpm dev
pnpm typecheck   # tsc --noEmit — the only working static gate
pnpm build
```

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

## Data model (easy to get wrong)

- Profile JSON is saved under `localStorage["biax:profile:v1"]`
  (`STORAGE_KEY` in `lib/profile.ts`). Uploads go to IndexedDB `biax-media` and
  are referenced as `idb:<key>` (`lib/media.ts`, `components/use-media-src.ts`).
- Seeded demos (`mila`, `kai`, `nova`, `rio`, `juno` in `lib/demos.ts`) always
  win over saved localStorage profiles. Don't add a fallback that lets a saved
  profile shadow a demo.
- Load saved JSON through `mergeProfile()` in `lib/profile.ts` (editor and
  public profile do this). It backfills new `BiaProfile` fields for older
  localStorage payloads; a raw cast can leave them `undefined`.
- `profile.views` is the base count plus a per-session local boost from
  `lib/views.ts` (stored under `localStorage["biax:views:v1"]`, one increment
  per tab via `sessionStorage`). There is no server-side counter.
- Badges in `lib/badges.ts` are derived from the profile, not stored; only
  `pinnedBadges` is persisted. Add new achievements there.
- Demo auth is only the `biax_demo=1` cookie set by `/api/demo-login`;
  `/dashboard` redirects to `/login` without it. `/api/logout` deletes it.
- Any component reading localStorage/IndexedDB must be a client component and
  render a loading state before hydration (see `PublicProfile`).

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

- Tailwind v4 is CSS-first: tokens live in `@theme` in `app/globals.css`; there
  is no `tailwind.config.*`. Use the existing oklch tokens (`bg`, `ink`,
  `muted`, `faint`, `line`, `accent`, `cyan`, `ok`, `err`) and utilities
  `.glass`, `.glass-soft`, `.grad-text`, `.grad-brand`, `.shine`, `.reveal`.
- Fonts are wired in `app/layout.tsx`: Nunito body, Fredoka display, JetBrains
  Mono. README says "Unbounded" — that is stale.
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
- Upload sizing lives in `lib/profile.ts`: videos `MAX_VIDEO_MB = 50`,
  images/avatars `MAX_UPLOAD_MB = 15`. Custom fonts use `MAX_FONT_MB = 5` from
  `lib/fonts.ts`; uploaded tracks use `MAX_AUDIO_MB = 25` from `lib/audio.ts`.
  Replacing/clearing an upload deletes the old IndexedDB entry; preserve that
  cleanup.
- Uploaded fonts are stored like other media (`idb:<key>`) and loaded through
  `useCustomFont` / `FontFace`; don't set a custom family without loading it.
- The player resolves `idb:` audio through `useMediaSrc` before creating the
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
