# bi.ax

One link for everything: music, videos and socials on a single page, at `bi.ax/<name>`.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- Unbounded / Nunito / JetBrains Mono via `next/font`
- Simple Icons for brand glyphs, Lucide for UI icons

## Run

```bash
pnpm install
pnpm dev
```

Production:

```bash
pnpm build
pnpm start
```

## Layout

```
app/            routes (landing, /demo/[slug], auth stubs)
components/     UI building blocks
lib/            demo profiles, username rules
.tmp/           local scratch: screenshots, logs (gitignored)
```

## Routes

| Route | What |
| --- | --- |
| `/` | landing with live name check |
| `/<name>` | public profile page (`mila`, `kai`, `nova`, `rio`, `juno` are seeded) |
| `/demo/<name>` | same as above, kept for links |
| `/login` | demo sign-in, no password |
| `/me` | local-only view of your saved profile (even for reserved handles) |
| `/dashboard` | page editor with live preview |

## Demo flow

`/login` → `enter demo account` → `/dashboard`. Edits are stored in
`localStorage` under `biax:profile:v1`, so the page at `/<handle>` shows your
version. No database yet; `isUsernameTaken` is still a stub.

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
  Instagram, X, GitHub and Steam on the page in one click. Hover previews show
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
badge database. View milestones (50, 500, 5k, 50k) use `views`, which is a base
count plus a device-local boost that increments once per browser session
(`lib/views.ts`). A real backend would own the global counter.

## Media

`public/media/bg-night.mp4` (16s seamless deep-blue loop) and
`public/media/demo-track.mp3` (24s ambient loop) were generated locally with
ffmpeg, so the demo has real video and audio without external assets.

## Username rules

Lowercase `a-z`, `0-9` and dashes, 3–20 characters, no leading/trailing dash.
Reserved words live in `lib/username.ts` — pages sit at the root of the domain,
so any word that collides with an app route must stay blocked.

## Notes

- Name availability is a stub in `lib/username.ts`; swap `isUsernameTaken` for a DB lookup.
- Profile backgrounds are animated gradients for now. A real video/photo can be
  dropped into `components/profile-aura.tsx` once uploads exist.
