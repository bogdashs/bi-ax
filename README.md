# r1x.lol

One link for everything: music, videos and socials on a single page, at `r1x.lol/<name>`.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- Postgres + Drizzle ORM, argon2id passwords, DB-backed sessions
- Unbounded / Nunito / JetBrains Mono via `next/font`
- Simple Icons for brand glyphs, Lucide for UI icons

## Run

```bash
pnpm install
cp .env.example .env.local   # DATABASE_URL
pnpm db:dev                  # embedded Postgres, keep this running
pnpm db:migrate              # first run only
pnpm dev                     # second terminal
pnpm mail:dev                # optional: SMTP sink + viewer on :8025
```

`pnpm db:dev` runs a real PostgreSQL from `embedded-postgres` inside `.data/pg`
(no Docker or system Postgres needed). Point `DATABASE_URL` at any Postgres for
production.

Production:

```bash
pnpm build
pnpm start
```

Uploads are written to `UPLOAD_DIR` (default `.data/uploads` in the working
directory) and served from `/api/media/...`. With `output: "standalone"` the
working directory is the build output, so on a server set `UPLOAD_DIR` to a
stable path (for example `/srv/biax/uploads`) and include it in backups — a
redeploy replaces `.next/standalone`.

```bash
UPLOAD_DIR=/srv/biax/uploads node .next/standalone/server.js
```

## Layout

```
app/            routes (landing, profiles, auth, editor)
components/     UI building blocks
lib/            profiles, username rules, auth, db schema/queries
drizzle/        generated SQL migrations
scripts/        dev database and local response workaround
.tmp/           local scratch: screenshots, logs (gitignored)
```

## Routes

| Route | What |
| --- | --- |
| `/` | landing with live name check |
| `/<name>` | public profile from Postgres (`mila`, `kai`, `nova`, `rio`, `juno` are seeded) |
| `/demo/<name>` | same as above, kept for links |
| `/register` | create an account: name, email, password, code |
| `/login` | email + password sign-in |
| `/me` | local-only view of the saved draft (even for reserved handles) |
| `/dashboard` | page editor with live preview |

## Accounts

Registration stores a user and their starter profile in Postgres, then sets the
`biax_session` HttpOnly cookie. The editor autosaves the profile to the server
(debounced), and `/<handle>` renders it for every visitor.

Email delivery is switchable with `EMAIL_MODE`:

- `off` — registration needs one of the comma-separated `BETA_CODES`; nothing
  is sent (development default). Empty `BETA_CODES` closes registration in this
  mode;
- `smtp` — a random six-digit code is hashed into `email_codes` and sent
  through the `SMTP_*` settings; production defaults to this and fails closed
  when SMTP is missing;
- `guest` — no code step; the account is created immediately (email is still
  the login name).

For local testing run `pnpm mail:dev`: it starts an SMTP sink on
`127.0.0.1:1025`, stores messages in `.data/mail` and serves a viewer at
<http://127.0.0.1:8025>. Set `EMAIL_MODE=smtp`, `SMTP_HOST=127.0.0.1`,
`SMTP_PORT=1025`. Passwords are hashed with argon2id; SMTP codes are argon2id
hashes with a 10-minute expiry and five attempts; sessions last 180 days with
"stay signed in" (one day without) and are revoked on logout.

The anonymous demo account (`/api/demo-login`) has been removed; the editor
now always requires a real account, and uploads go to the server.


## Editor

Tabs: `basics`, `colors`, `background`, `player`, `links`, `card`, `badges`,
`page`.

- **background** — gradient, demo loop, or your own media: images/gifs up to
  15 MB, video up to 50 MB. Overlay effect (stars, grid, noise, orbs) with a
  strength slider, plus readability controls: darken, blur, saturation,
  vignette, video speed and pause.
- **colors** — 12 palettes, free hue sliders, color strength and a switch to
  freeze the animated gradient.
- **card** — 10 presets: classic, compact, showcase, projects, terminal, poster,
  split, bento, duo and ticket. Link style (auto/pills/rows/blocks/grid/icons),
  avatar shape and size, name size, card width, visibility switches for avatar,
  role, bio, badges, labels and stats, 4 cursor effects with hue, opacity, size
  and blur tuning, cursor trails (sparkle/stars/smoke) and an optional custom
  cursor dot, 4 card surfaces, corner radius, profile font (3 presets or your
  own woff2/woff/ttf/otf up to 5 MB), name effects, 3D tilt, magnetic links and
  an animated gradient border (hover or always, with width/speed/color).
- **player** — track title / URL, or upload your own audio (mp3, wav, ogg, m4a,
  flac up to 25 MB). Full, compact or vinyl style; pin it to a page corner or
  drag it anywhere in free mode; default volume, autoplay, loop, bars and time
  switches. The play button has its own opacity, blur and color. The speaker
  button opens a volume slider. Audio-reactive mode drives the card glow, avatar
  halo, cursor and waveform bars from the live spectrum.
- **page** — browser tab title, emoji favicon, card entrance animation, loading
  curtain, click effect, and the customizable “click to enter...” gate that
  autoplay uses to unlock audio.
- **links** — label, URL and icon. The icon set includes NameMC, Modrinth,
  CurseForge, SpigotMC, Steam, Roblox, Itch.io, ArtStation, Reddit, Bluesky,
  Mastodon and more. A quick-add row puts Telegram, TikTok, YouTube, Discord,
  X, GitHub and Steam on the page in one click. Hover previews show
  a floating card with the site favicon or a custom image per link.
- **badges** — achievements earned from views, links, media and styling. Pin up
  to 4 to show next to your name.
- **avatar** — upload an image (up to 15 MB) or keep the monogram. Choose the
  shape and size, then frame the photo: zoom and drag the preview (or use the
  horizontal/vertical sliders) to pick which part is visible. Add a rotating
  ring (dashed/double/orbit), a soft halo or an online dot.

Uploads are stored in IndexedDB (`biax-media`) and referenced as `idb:<key>`,
so they survive a reload but never leave the device. A real backend replaces
this with object storage later.

## Achievements

Badges are derived from the current profile in `lib/badges.ts` — there is no
badge database. View milestones (50, 500, 5k, 50k) use `views`, which is the
real server-side view counter (`profiles.views` for accounts, `demo_views` for
the seeded demo pages): one counted visitor per profile per rolling 24 hours.
The visitor key is a salted IP + coarse browser-family hash kept only in an
in-memory TTL cache; accepted views are buffered and flushed to Postgres in
batches. A reload from the same client does not add a view; a different client
or a later visit does. Bot, prefetch, paused-page and owner requests are not counted.

## Media

`public/media/bg-night.mp4` (16s seamless deep-blue loop) and
`public/media/demo-track.mp3` (24s ambient loop) were generated locally with
ffmpeg, so the demo has real video and audio without external assets.

## Username rules

Lowercase `a-z`, `0-9` and dashes, 3–20 characters, no leading/trailing dash.
Reserved words live in `lib/username.ts` — pages sit at the root of the domain,
so any word that collides with an app route must stay blocked.

## Notes

- Name availability is real now (`/api/username` + `profiles.handle` unique);
  the client field is only a hint, signup and saves re-check.
- Profile backgrounds are animated gradients for now. A real video/photo can be
  dropped into `components/profile-aura.tsx` once uploads exist.
- Account media still lives in the browser (`idb:`), so a profile opened on
  another device shows the layout but not its uploaded files. Moving uploads to
  object storage is the next backend step.
