# 24Ninjas Dojo

Create a new app called "Dojo" (by 24ninjas). It will be hosted at dojo.24ninjas.in.

Set up only the basic skeleton for now. The full features will be built later.

Stack: React + Vite + TypeScript + Tailwind. No backend, no Supabase, no login, no analytics. The app must work fully in the browser.

Design (mobile-first, 390px wide phone first, Android Chrome):

- Background near-white oklch(0.99 0 0), text near-black oklch(0.18 0 0)

- Accents: moss #4a5d3a (primary buttons, active states) and brown #8b5e3c (secondary)

- Fonts: Space Grotesk for headings, Inter for body (Google Fonts)

- 1px hairline borders, 20px rounded cards, pill-shaped buttons, no shadows

- Lucide icons at 2px stroke

Screens:

- Bottom navigation with 3 tabs: Home, Today, Settings

- Home: heading "Train daily. Unlock ninja mode." and 5 tool cards: Focus Timer (full-width card at the top), then Goal Builder, Task List, Habit Tracker and Revision Planner in a 2x2 grid. Each card has an icon, the tool name and a one-line status placeholder.

- Each tool card opens an empty placeholder page with a back arrow and the tool name.

- Today and Settings: empty placeholder pages with a heading.

- Footer on Home: "Dojo by 24ninjas · No login. No tracking. Your data stays on this phone."

Keep the code clean and simple. Put each tool in its own folder under src/tools/ so more tools can be added later.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://dojo-24ninjas.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fbdeb2e4-6a6e-425e-8fcf-8d75abba1cd8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
