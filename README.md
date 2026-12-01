<p align="center">
  <img src="public/icons/icon.svg" width="72" alt="Dojo logo" />
</p>

<h1 align="center">dojo</h1>

<p align="center">
  <strong>Train daily. Unlock ninja mode.</strong><br />
  Simple, proven learning and productivity tools in one place.<br />
  No login. No tracking. Your data stays on your device.
</p>

<p align="center">
  <a href="https://dojo.24ninjas.in">Open the app</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="LICENSE">Free to use</a>
</p>

---

## What is Dojo?

A dojo is a place to train. **Dojo** gathers the techniques that help students focus,
plan and remember, and turns each one into a small, friendly tool for your phone. Open
**Today** each morning: your goals, top 3 tasks, habits and revisions are in one view.
Practise a little every day, and the skills that matter start to stick.

**Why Dojo?**

- **Proven, not trendy.** Every tool is built on a well-known technique, explained in
  the app in a few lines.
- **Private by design.** No account, no server, no analytics. Everything is saved in
  your browser, on your device. Back up and restore with a single file.
- **Works offline.** Add it to your home screen and it opens like an app, even without
  internet.

<table>
  <tr>
    <td><img src="docs/screenshots/today.png" width="220" alt="Today: goals, top 3 tasks, habits and revisions" /></td>
    <td><img src="docs/screenshots/tools.png" width="220" alt="Tools" /></td>
    <td><img src="docs/screenshots/focus-timer.png" width="220" alt="Focus Timer" /></td>
    <td><img src="docs/screenshots/task-list.png" width="220" alt="Task List as an Eisenhower Matrix" /></td>
    <td><img src="docs/screenshots/revision.png" width="220" alt="A revision card with a recall prompt" /></td>
  </tr>
  <tr>
    <td align="center">Today</td>
    <td align="center">Tools</td>
    <td align="center">Focus Timer</td>
    <td align="center">Task List</td>
    <td align="center">Revision</td>
  </tr>
</table>

## The techniques

| Tool | Technique | In one line |
| --- | --- | --- |
| **Focus Timer** | Pomodoro Technique (Francesco Cirillo, 1980s) | Focus for 25 minutes, rest for 5; short sprints keep your mind fresh. |
| **Goal Builder** | SMART goals (George T. Doran, 1981) | Turn a vague wish into a Specific, Measurable, Achievable, Relevant, Time-bound goal. |
| **Task List** | Eisenhower Matrix | Sort by urgent and important; your top 3 for today follow by themselves. |
| **Habit Tracker** | Atomic Habits (James Clear, 2018) | Stack a tiny habit on an existing routine, start with 2 minutes, never miss twice. |
| **Revision Planner** | Spaced repetition and active recall (Hermann Ebbinghaus, 1885) | Recall a topic on day 1, 3, 7, 14 and 30 so it stays for good. |

## Built with Lovable + Claude

Dojo was built with [Lovable](https://lovable.dev) for the app foundation and visual
editing, and [Claude](https://claude.com/claude-code) (Claude Code) for features,
polish and tests. Changes from both land in this repository.

## Run it locally

**You need**

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org) 22 LTS (20.19 or newer also works)
- [Bun](https://bun.sh) (recommended, since the lockfile is `bun.lock`); npm works too

**1. Get the code**

```bash
git clone https://github.com/24ninjas/dojo-24ninjas.git
```

```bash
cd dojo-24ninjas
```

**2. Install dependencies**

```bash
bun install
```

**3. Start the app**

```bash
bun run dev
```

Open http://localhost:8080. Changes you make in `src/` reload instantly.

**4. Try it on your phone (optional)**

With your phone on the same Wi-Fi as your computer:

```bash
bun run dev -- --host
```

Then open `http://<your-computer's-IP>:8080` on the phone.

**5. Check your changes**

```bash
bun run test
```

```bash
bun run lint
```

```bash
npx tsc --noEmit
```

**6. Build for production**

```bash
bun run build
```

The build is a Cloudflare Worker in `.output/`. Offline mode (the service worker) runs
only in a production build. To try it locally, see
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#commands).

Using npm instead? Run `npm install`, then `npm run dev`, `npm test` and so on.

## Project guide

- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): how it's built, how to add a tool,
  storage, offline, testing and past decisions.
- [docs/PRD.md](docs/PRD.md): the product requirements.
- Each tool lives in `src/tools/<id>/` and is registered in `src/tools/index.ts`.

## Contributions

This repo is shared as is, for anyone to read, learn from and build on. **Pull requests
and issues aren't accepted.** Fork it and make it your own instead.

## License

Free to use, no strings attached. Copy it, change it, ship it, sell it. No credit
needed. See [LICENSE](LICENSE).
