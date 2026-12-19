# aura. — conversations in deep glass

A dark-first, glassmorphic messenger built with **React 19 + TypeScript + Vite**. It keeps WhatsApp's interaction model — chats, stories, calls, ticks, replies, reactions, voice notes, groups, disappearing messages — and rebuilds it around a new identity: layered deep-blur glass, an animated aurora field, and a floating pill nav that expands the active tab.

The UI takes cues from three references supplied for this project: the floating mobile nav bar, the Chatloop chat kit (stories, pinned chats, gradient chat screens), and the violet two-pane conversation layout.

> Not affiliated with WhatsApp / Meta. Aura is an original design-first messenger.

**Live demo: https://the-sit.github.io/the-chat/** — deployed from `main` with GitHub Pages.

---

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build       # type-check + production build
npm run build:pages # production build for the /the-chat/ GitHub Pages path
npm run preview     # preview the production build
```

The app boots with seeded demo conversations so every screen is alive on first load. Everything is stored locally in `localStorage` — reset it any time from **Settings → Reset demo data**.

---

## A look inside

![Aura desktop — an open conversation with deep-glass bubbles, monogram avatars and the story rail](docs/desktop-thread.webp)

<p align="center">
  <img src="docs/mobile-chats.webp" alt="Aura mobile chat list with story rail, filters and floating pill nav" width="300" />
  <img src="docs/mobile-thread.webp" alt="Aura mobile conversation with gradient bubbles and glass composer" width="300" />
</p>

The screenshots above are captured from the running app at 1440×900 and 390×844 (full-resolution files in [`docs/`](docs)).

---

## What's inside

### Chats
- Pinned + recent sections, unread badges, muted icons, archived drawer
- Filters for **All / Unread / Groups / Pinned** with live counts
- Search across chat names, people, and message text
- Inline typing indicator, draft preview, last-message ticks
- Long-press (touch) or hover menu to pin, mute, mark read, archive, or delete
- Story rail with unseen/seen rings and an “add story” affordance

### Conversation
- Grouped message bubbles with authored glass tails and day separators
- Delivered/read ticks, timestamps, edited + deleted states
- Reply quoting, emoji reactions (with counts), copy, delete
- Photo messages with a full-screen lightbox
- Voice notes with a playable waveform
- In-chat search and scroll-to-latest
- Disappearing-messages banner and end-to-end encryption notice
- Composer with emoji picker, attachment sheet, auto-growing input, and a recording flow
- Chat info sheet: members, shared media, mute/favourite, call shortcuts

### Stories
- Card grid for recent and viewed updates
- Full-screen viewer with segmented progress bars, tap/hold navigation
- Text and photo stories, captions, like + reply controls
- Text-status composer with gradient background presets

### Calls
- Grouped call history (today / yesterday / earlier) with missed indicators
- Contact picker to start a call
- Simulated call overlay for voice and video with pulse rings, equalizer, timer, mute/speaker/camera controls, and call logging

### Personalisation
- **7 accent palettes** — Aurora, Emerald, Sunset, Rose, Ice, Violet, Amber
- **Glass depth slider** — tunes `backdrop-filter` blur from soft to deep across panels, bubbles and sheets
- **Light / Dark / System** themes
- **6 chat wallpapers** rendered as layered radial gradients
- Reduce motion, compact density, read receipts, typing indicators, sounds, demo replies
- Profile editor with name, about, phone and a hue-shifting monogram avatar

### Layouts
- **Mobile**: full-bleed chat list, floating pill nav, thread slides over the list with its own composer
- **Desktop**: glass window with an expandable icon rail, a 384px conversation pane, and a thread pane — plus a branded empty state when nothing is open

---

## Design system

- **Deep glass**: translucent gradients (`--glass-1/2`), saturated backdrop blur (`--glass-blur`), inset sheen, and deep shadows
- **Monogram identity**: initials on hue-driven gradients, with presence dots and unseen/seen story rings doing the identity work
- **Ambient field**: four drifting blurred blobs, a subtle grid, film grain, and a vignette; all colour-driven by the active accent
- **Type**: Manrope (display) + Inter (UI), self-hosted through Fontsource
- **Tokens**: colours, radii, easing, glass strength and wallpapers live in `src/styles/tokens.css`; the runtime `applyAppearance()` writes blur/theme attributes from settings
- **Motion**: spring easings on press, expanding nav pills, bubble entry, typing dots, story bars — all disabled by the reduce-motion setting and `prefers-reduced-motion`

---

## Project structure

```
src/
├─ App.tsx                 # shell, routing state, overlays
├─ components/
│  ├─ Ambient.tsx          # aurora background
│  ├─ Avatar.tsx           # gradient/monogram avatars + ticks
│  ├─ Nav.tsx              # desktop rail + floating pill nav
│  ├─ ChatsScreen.tsx      # list, filters, stories, row menus
│  ├─ ChatThread.tsx       # header, timeline, info, call actions
│  ├─ MessageBubble.tsx    # bubbles, media, voice, reactions
│  ├─ Composer.tsx         # input, emoji, attachments, recorder
│  ├─ UpdatesScreen.tsx    # story grid + status composer
│  ├─ StoryViewer.tsx      # full-screen story player
│  ├─ CallsScreen.tsx      # call history
│  ├─ CallOverlay.tsx      # simulated voice/video call
│  ├─ SettingsScreen.tsx   # appearance, glass, toggles
│  ├─ ProfileSheet.tsx     # profile editor
│  ├─ NewChatSheet.tsx     # contacts + group creation
│  ├─ ChatInfoSheet.tsx    # members, media, actions
│  ├─ Sheet.tsx / Toast.tsx / Controls.tsx / Brand.tsx
├─ lib/
│  ├─ types.ts             # domain model
│  ├─ seed.ts              # demo people, chats, messages, stories
│  ├─ store.tsx            # reducer, persistence, message API, demo replies
│  ├─ demo.ts              # reply + reaction generator
│  ├─ theme.ts             # accent/wallpaper metadata + appearance
│  ├─ time.ts              # formatting helpers
│  └─ hooks.ts             # media queries, long-press, sticky scroll
└─ styles/
   ├─ tokens.css           # design tokens, themes, accents, wallpapers
   ├─ base.css             # reset, ambient, glass primitives, sheet, toast
   ├─ shell.css            # frame, rail, nav, chat list, placeholder
   ├─ chat.css             # thread, bubbles, composer, lightbox
   └─ screens.css          # settings, stories, calls, sheet internals
```

---

## Demo behaviour & data

- Seeded state covers **12 conversations** (one archived), **59 messages**, **5 stories**, and **6 call records** with Dar es Salaam flavour.
- Avatars are generated monograms (name initials over accent-tinted gradients) — no external image services and no upload step.
- Photography in `public/media` was generated for this project (harbour, studio flatlay, coffee, beach).
- **Demo replies** are on by default: when you send a message, the contact starts typing and answers a few seconds later (occasionally reacting). Turn this off in Settings.
- Everything persists across reloads. State is versioned (`aura.state.v1`) and seeded again if the shape changes.
- Reset from **Settings → Data & about → Reset demo data**.

---

## Keyboard & gestures

| Action | Shortcut |
| --- | --- |
| Search conversations | `⌘K` / `Ctrl K` |
| Send message | `Enter` (Shift+Enter for newline) |
| Close sheet / lightbox / story | `Esc` |
| Next / previous story | `→` / `←` |
| Chat actions (touch) | long-press a chat row |
| Message actions (touch) | long-press a bubble |
| React on desktop | hover a bubble → smile icon, or double-click to ❤️ |

---

## Notes & next steps

This is a complete, self-contained front-end product demo. A real deployment would add authentication and a realtime backend (e.g. Supabase tables for profiles/chats/messages with row-level security and realtime subscriptions), push notifications, and media upload. The data layer is intentionally isolated in `src/lib/store.tsx` to make that swap straightforward.

## Deployment

`main` deploys automatically to GitHub Pages through [`.github/workflows/static.yml`](.github/workflows/static.yml). The workflow installs dependencies, type-checks, builds with `--base=/the-chat/`, writes an SPA fallback, and publishes `dist/` to the `github-pages` environment.

If you would like, the next iteration can wire this UI to a Supabase project with real accounts, presence and live message sync.
