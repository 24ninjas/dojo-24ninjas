# Dojo: development guide

How Dojo is built, how to add a tool, how to test it, and the decisions behind it.
Read this, `AGENTS.md` and `docs/PRD.md` before changing code. Mockups are in
`docs/mockups/`, design tokens in `docs/design/tokens.json`.

## Ground rules

- **Public and free.** The repo is public and released under The Unlicense (public
  domain, see `LICENSE`). Settings links to it at the top. Never commit secrets.
- **README screenshots** live in `docs/screenshots/` (390×844 at 2x, light mode,
  sample data). Retake them when a pictured screen changes noticeably.
- **No backend, no login, no analytics.** All student data stays in the browser
  (IndexedDB). Never send student content anywhere.
- **Lovable syncs `main`.** Never force-push or rewrite pushed history. Keep `main`
  building. Run one session (or the Lovable editor) at a time that pushes to `main`.
- **Don't edit** `vite.config.ts` plugins, `src/routeTree.gen.ts` or other generated
  files. Lovable regenerates them.
- **Mobile first:** Android Chrome at 390px, touch targets at least 44px.
- **Look:** hairline borders, 20px cards, pill buttons, no shadows, moss `#4a5d3a`
  primary, brown `#8b5e3c` secondary, Space Grotesk headings, Inter body, Lucide icons
  (2px stroke), no emoji.

## Stack

TanStack Start (React 19, TanStack Router, server-side rendering), Tailwind CSS v4,
shadcn/ui, date-fns, zod, sonner (toasts), vaul (bottom sheets). Lovable publishes it
as a Cloudflare Worker (`.output/server`) with static files in `.output/public`.
Package manager: bun (`bun.lock`).

## Where things live

```
src/
  routes/                 pages: / (Today), /tools (the tools grid), /tools/$toolId,
                          /settings; /today redirects to /
  tools/                  one folder per tool, plus the registry
    index.ts              the registry: add a tool here; the first is full width on Tools
    types.ts              the Tool type
    <id>/index.ts         the tool's registry entry (id, name, icon, tip, Page)
    <id>/*.ts             pure logic (no React), with tests in __tests__/
    <id>/store.ts         the tool's storage hooks
    <id>/<Name>.tsx       the screen
  components/             shared UI: AppHeader (logo + theme, on every page), BottomNav
                          (with the footer line), Welcome (tour), ToolHeader + BulbTip,
                          Chip, TodayView, Nudges, settings/*, TodayDate,
                          feedback/ (the feedback kit); ui/ is shadcn
  lib/
    storage/              IndexedDB layer, useStored hook, backup/restore, persist
    theme.ts              light/dark
    reminders.ts          backup reminder rules (FR-11)
    install.ts            add-to-home-screen (FR-13)
    welcome.ts            whether the welcome tour was seen
    feedback.ts           haptics (with its setting) and reduced-motion helpers
    pwa.ts                registers the service worker
  styles.css              all design tokens (Tailwind v4: no tailwind.config.js)
public/
  sw.js                   service worker (offline)
  manifest.webmanifest    PWA manifest
  icons/                  app icons, drawn from the Dojo logo (rings moss, brown, moss,
                          brown centre, as on 24ninjas.in; same in components/Logo.tsx)
  favicon.ico             the same mark, 16 to 256 px
```

## Adding a tool

1. Create `src/tools/<id>/`. The `id` becomes the URL (`/tools/<id>`) and the storage
   namespace, so it must be unique and contain no `/`.
2. Put the technique's logic in a plain `.ts` file with no React, and test it in
   `__tests__/`. Every existing tool does this (`engine.ts`, `smart.ts`, `matrix.ts`,
   `habits.ts`, `spaced.ts`).
3. Add `store.ts` with hooks such as
   `useStored<MyType[]>("<id>", "items", [])`. Only ever store under your own `id`.
4. Build the screen as a component. The page header (title and bulb tip) is
   added for you by `ToolHeader`; render only the body.
5. In `<id>/index.ts`, export `tool: Tool` with `id`, `name`, a Lucide `icon`, the
   `tip` (technique name, origin line, about three lines of "what and why") and `Page`.
6. Add it to the array in `src/tools/index.ts`.

That's all. Routing, the Tools tile, the welcome tour card, the bulb tip (which opens by itself on a first
visit), backup and restore, and offline caching all pick the new tool up automatically.
Adding it to Today is a deliberate, separate change in `components/TodayView.tsx`.

## Data and storage

- **One IndexedDB database** called `dojo`, with one key-value store. Keys are
  `<namespace>/<key>`. A namespace is a tool id, `app` (app settings) or `meta`
  (bookkeeping, which is left out of backups).
- **`useStored(ns, key, initial)`** returns `[value, setValue, ready]`. Values are
  cached in memory, synced across tabs (BroadcastChannel), and safe under
  server-side rendering (they return `initial` on the server). Render nothing, or a
  placeholder, until `ready`, so a first render never shows an empty state by mistake.
- **The first time a tool saves something**, Dojo calls `navigator.storage.persist()`
  and records `meta/firstUseAt`. Saves to `app` and `meta` don't count.
- **Theme** lives in `localStorage` (`dojo:theme`), not IndexedDB, so a tiny inline
  script can set the class before the first paint. It's a device preference, so it
  isn't in backups.

Keys in use:

| Namespace | Keys |
| --- | --- |
| `focus-timer` | `timer`, `prefs` (durations, keepAwake, alerts), `sessions`, `label` (what the student is working on) |
| `goal-builder` | `goals`, `draft` |
| `task-list` | `tasks` |
| `habit-tracker` | `habits` (list); legacy `habit`, `past` (read-only) |
| `revision-planner` | `topics` |
| `app` | `tipSeen:<toolId>`, `backupInterval`, `installDismissed`, `welcomeSeen`, `haptics` |
| `meta` | `lastBackupAt`, `firstUseAt`, `backupMilestone`, `backupSnoozedUntil` |

**Changing a stored shape:** students keep old data on their phones and in backup
files, so read old shapes gracefully (default any missing fields). A backup file is
`{ app: "dojo", format: 1, exportedAt, data: { <ns>: { <key>: value } } }`. Bump
`BACKUP_FORMAT` in `lib/storage/backup.ts` only for a breaking change, and add a
migration when you do.

## Feedback kit

Small, satisfying feedback for each tool's main action. No points or scores (a solo app
has no one to compare with, so gamification was dropped on purpose).

- **Components** (`components/feedback`): `BrushCheck` (a real checkbox whose tick
  draws like a brush stroke; pair the text with `fb-strike` and `data-done`),
  `RingCheck` (a ring fills, then a check draws; `animate={false}` for things already
  done on load), `RollingNumber` (counts roll up or down, still on first render) and
  `useRise` (a key that changes only when a number goes up, for one-off pops).
- **CSS** (`styles.css`): every class starts with `fb-` (`fb-strike`, `fb-draw`,
  `fb-pop`, `fb-roll-up/down`, `fb-fade-in`, `fb-leave`). Under reduced motion the
  global rule shortens durations and a kit rule drops delays.
- **Haptics** (`lib/feedback.ts`): `useHaptic()` returns `haptic("tick" | "success")`,
  gated by Settings → App → Vibrate on actions (`app/haptics`, on by default). iPhone
  has no vibration API, so it's visual only there. Focus Timer's end-of-session buzz
  stays under its own "Sound and vibration" switch.
- **Wired in:** focus complete ("Focus done" in the ring, the round dot pops), task
  tick (Task List and Today; a clean sweep of the top 3 buzzes "success"), habit done
  (check draws, streak rolls, today's cell and the flame pop), revision done (dot fills,
  check draws, the card slides away, then it saves) and goal +1 (count and % roll; the
  finishing tap draws the check).
- Animate only on a fresh action, never on page load: use local "just done" state,
  `useRise`, or CSS transitions (which don't run on first paint).

## Offline and install (PWA)

- **The manifest** makes Dojo installable. **The service worker** (`public/sw.js`)
  makes it open with no internet:
  - Pages come from the network first, with the cached copy used when offline.
  - Hashed `/assets/` files and Google Fonts come from the cache first.
- **After the first online visit,** the app sends its routes (built from the tool
  registry) to the worker. The worker fetches every route's HTML, follows every
  `/assets/` file and chunk import, and caches all of it. A page that uses files the
  worker doesn't know (that is, a new deploy) triggers the same warm-up again, and
  files from old builds are dropped.
- **Registered only in production builds and only outside iframes**, never in
  `vite dev` or the Lovable editor preview.
- **Bump `VERSION` in `sw.js`** only to throw away every cache after changing the
  worker's logic.
- After a deploy, a student's first open can still show the previous build; the
  next open shows the new one. That's normal for offline apps.

## Commands

```bash
bun install
```

```bash
bun run test
```

```bash
npx tsc --noEmit
```

```bash
npx eslint .
```

```bash
bun run build
```

Lint currently shows 6 warnings, all in shadcn's `src/components/ui/` files. Leave
them, and add no new ones. Run Prettier on files you change, but don't reformat
`src/routes/README.md`.

**Dev server.** In Claude's cloud machines, listening on IPv6 fails, so pass an
IPv4 host:

```bash
npx vite dev --host 127.0.0.1 --port 5173
```

**Testing the real production build** (needed for the service worker and offline):
`vite preview` doesn't work, because the build is a Cloudflare Worker. Build, then
run Wrangler from the repo root (where `.wrangler/deploy/config.json` points it at
the build). Don't add Wrangler to `package.json`.

```bash
bun run build && npx -y wrangler@4 dev --ip 127.0.0.1 --port 8787
```

**Browser checks** use the preinstalled Playwright and Chromium at a 390×844
viewport. Useful tricks:

- `page.clock.setFixedTime(...)` or `clock.install()` with `runFor()` to test dates,
  streaks and the timer without waiting.
- `context.setOffline(true)` for airplane mode, after waiting until the
  `dojo-meta-v1` cache's `/__dojo/state` entry lists some assets.
- `await import('/src/lib/storage/index.ts')` in `page.evaluate` (dev server only) to
  seed data.
- CDP `Page.getInstallabilityErrors` should return `[]`.

## Decisions to know (and maybe revisit)

- **Backup on Android goes out as `.txt`.** Chrome's share sheet refuses `.json`, so
  `shareBackup` tries `.json`, then the same JSON as `.txt`, then a download. Restore
  accepts both.
- **Clear all data** (Settings → Your data): after a warning, `clearAll()` empties the
  whole `dojo` store, meta included, then reloads at `/`, so the app starts as new
  (welcome tour and all). The theme choice (localStorage) and offline caches stay.
- **Backup reminder** (the PRD's open question) does both: every 14 days (7 days or
  off in Settings) since the last backup or first use, and after milestones (a new
  goal, every 7-day habit streak). "Later" snoozes the time-based reminder for 3 days;
  milestones still show.
- **Install prompt:** Chrome's `beforeinstallprompt` is captured as soon as the app
  loads. The Today card appears only after first real use; iPhone gets Share → Add to
  Home Screen steps. Installing asks for persistent storage again.
- **Task List:** a plain tap opens the task sheet (the PRD's "tap to move"). The
  mockup's "tap and hold" was dropped because students wouldn't find it. New tasks
  default to Important and not Urgent (Schedule). Each task is one line, with "…"; the
  sheet shows it in full. "Clear N done" asks first, then offers Undo.
- **Top 3 is automatic** (`topToday`): the first three tasks in matrix order (Do now,
  Schedule, Delegate, Drop; list order within each). Tasks ticked off today keep their
  place, so finishing all three clears the day; they drop out tomorrow. There is no
  Top 3 screen or starring any more (an old `top` field in saved tasks is ignored), and
  Today shows the three with a focus button on each open one.
- **No text selection outside fields:** `body` has `user-select: none` and
  `-webkit-touch-callout: none` so taps never trigger Chrome's "Touch to Search" or the
  long-press menu; inputs and textareas opt back in.
- **Revision Planner:** revisions fall due on day 1, 3, 7, 14 and 30 after learning.
  If one is done late, the next keeps its usual gap from that revision, so one missed
  day doesn't make everything due at once (`nextDue` in `spaced.ts`).
  - A topic may be listed ahead of time with no `studied` date ("Not studied"); it is
    never due until logged as learned. Old topics all have a date, so nothing changed.
  - "Log what you learned today" (`logToday`): a new or not-studied topic starts today;
    one already in revision counts as revised today, even if early (once a day).
    Subject and topic fields suggest as you type; anything new can be typed.
  - Two tabs: Due today and Subjects. Subjects groups everything A to Z, folded; an
    open subject's last row adds topics (Enter adds one; pasting lines adds one per
    line, bullets and numbers stripped: `addPlanned`), and the list's last row adds a
    subject. Tapping a topic opens a sheet: Revise now / Learned it today / Revised it
    today, rename, delete.
  - Revising is always one subject and topic on a full-screen card (`RevisionCard`,
    also opened from Today): a generic recall prompt, then "Done revising" (no
    rating), with Undo in the toast. After day 30 the topic is Mastered.
- **Habit Tracker:** several habits, each a card with its stack, streak and month
  calendar, plus edit (pencil, keeps start date and ticks) and delete (asks first).
  Ticking is only by tapping a day (today or a past day; tap again to undo); there are
  no Mark done / Undo buttons or "never miss twice" box on the tool page. Today shows
  the habits in the same swipeable cards as goals, each with "Mark done". Old data:
  the single `habit` is read as the list until `habits` is first saved; `habit` and
  `past` stay untouched. "Did 2-min" marks from before still count and show as done.
- **Focus Timer, what you work on:** the "Working on" pill opens a sheet of today's
  open top 3 tasks, with "Something else" for free text. Each open top 3 task on Today
  has a timer button: it sets the label, starts focus now
  (ending a break if one is on; a running focus carries on) and opens the Focus Timer
  (`useFocusOn`, `focusNow` in `engine.ts`). The focus picker lists the same top 3. The ring shows only the phase; the dots
  show the round. Today's session count lives on Today, not under the timer.
- **Tools page tiles are just a big icon and the name.** Live numbers (sessions,
  streaks, due counts) belong on Today, so tools no longer have a status line.
- **Goal Builder:** two worked examples (Learn Python, Build a project). The pencil on
  a goal card reopens the wizard at S with the goal filled in (`DraftState.editId`);
  saving keeps the goal's id, created date and progress, caps progress at a smaller
  target and marks it done or not done to match (`applyEdit`). On Today, several active
  goals show as swipeable cards (soonest deadline first) with prev/next arrows and dots
  (`components/Carousel.tsx`, shared with habits).
- **Tool pages have no back arrow:** the bottom menu's Tools tab does that job.
- **Focus Timer runs app-wide:** `FocusRunner` (mounted once in `__root.tsx`) moves
  phases on, logs sessions, chimes, keeps the screen on and sets the tab title, on
  every screen. It saves the timer only when a phase ends, so tabs don't fight. A
  phase that ends while Dojo is open is announced (`announceFinish` /
  `useRecentFinish` in `live.ts`) for the "Focus done" moments.
- **The timer bar** (`FocusMiniBar`, docked above the bottom menu; `useMiniBar` decides):
  while a timer is in progress (running, paused, or a round waiting to start;
  `inProgress`) it shows the countdown, phase and task on every screen except the
  Focus Timer. With no timer, Today shows a "Start focus" bar there instead, once there
  are open tasks or focus done today. Tap either to open the Focus Timer. The root adds
  a spacer so it never covers a page. (A live card at the top of Today was tried and
  dropped for consistency.)
- **Hydration:** `useStored` returns `initial` (not ready) while React hydrates server
  HTML, even if the value is cached, then re-renders with it. Without this, keys the
  app-level timer loaded first made tool pages mismatch on a full load.
- **Focus Timer:** time is stored as an end timestamp, not a countdown, so it survives
  Android throttling a background tab and reloads. Breaks start by themselves; the
  next focus waits for Start. There are no background alerts (FR-04).
- **Today is the home page** (`/`); the tools grid moved to `/tools`, and `/today`
  redirects to `/` for old links and installed shortcuts.
- **Today's empty states are the call to action:** an empty section shows one big
  card that opens the tool ("Start adding your tasks"), and its small header link is
  hidden. The Focus row ("Start focus") shows only once there are open tasks or a
  focus session today. The newest goal still in progress is shown at the top.
- **Welcome tour** shows on `/` to new students: an intro card, one card per tool
  (built from the registry and each tool's tip), then Today. It shows once to every
  student, existing ones included, until `app/welcomeSeen` is true (Next to the end,
  Skip, or Go to Today). Settings → Welcome tour sets it to false to replay it.
- **Header and footer** are shared: `AppHeader` (logo, "dojo", theme switch) sits on
  every page, and the "By 24ninjas. No login…" line is part of the fixed bottom nav,
  so pages use `pb-32` to clear it.
- **Dates:** "today" headers render in the browser only (`TodayDate`), because the
  server runs on UTC time and would show yesterday's date in India after 6:30 pm.
- **Example goals and habits** are placeholder wording in `goal-builder/smart.ts` and
  `habit-tracker/habits.ts`.
- **Still open in the PRD:** the final name and web address, and languages (English
  only for now).

## Not yet verified on a real phone

The install flow, airplane mode on a device, the Focus Timer chime and vibration,
Screen Wake Lock, and sharing the backup to Drive or WhatsApp were tested in desktop
Chromium with stubs, not on Android or iPhone.
