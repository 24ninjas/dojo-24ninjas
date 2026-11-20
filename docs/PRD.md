# Dojo by 24ninjas - Product Requirements Document

Nov 20, 2026 · Vamsi

> Exported from the Dojo PRD doc on claude.ai. The doc is the source of truth; this copy is for coding agents working in this repo.

## 1. Context / Problem Statement

Dojo is a free, offline, mobile-first web app that puts proven productivity techniques in one screen for B.Tech students. No login, no tracking, and no data leaves the phone.

### Background

Most of the 24ninjas WhatsApp channel and LinkedIn followers are B.Tech students. Freshers often hear "manage your time" and "set goals", but nobody shows them how. Techniques like Pomodoro, SMART goals and the Eisenhower Matrix are decades old and proven, yet most first-year students have never heard of them. This work started from the idea of giving channel followers a simple set of tools that unlock their "ninja mode".

### Problem statement

B.Tech students, especially freshers, are unable to plan, focus and build consistent study habits because they don't know proven techniques and the apps that offer them are scattered, ad-heavy, need sign-up or are built for office workers. This results in lost hours, missed goals and last-minute exam and placement prep.

### Goals and success metrics

The free app has no analytics, so metrics come from the channel, voluntary feedback and the hosting dashboard (aggregate request counts, no tracking code in the app).

| Goal | Metric | Target |
| --- | --- | --- |
| Students discover and try the tools | Channel poll: "I have used Dojo" | To be set after launch |
| Students come back and keep using it | Channel poll: "I use Dojo every week" | To be set after launch |
| Students learn at least one new technique | Feedback form: "I learned a technique I didn't know" | To be set after launch |
| Tools are easy to use on mobile | Feedback form rating for ease of use (1-5) | 4 or above |
| No data is lost | Reports of lost data in channel or feedback | Close to zero |

**Non-goals:** Login, accounts or cloud sync. Analytics or any tracking in the free version. Social features, leaderboards or sharing feeds. A native Play Store app. Pro features (future scope only).

## 2. Personas / Users

| Persona | Who they are | Needs / goals | Pain points |
| --- | --- | --- | --- |
| Fresher | 1st or 2nd year B.Tech student, new to college life; mostly on a budget Android phone with limited data | Settle into a study routine, stop wasting time, set first real goals (DSA, projects, CGPA) | Never heard of these techniques; gets distracted by the phone; apps need sign-up or show ads |
| Placement-prep senior | 3rd or final year student preparing for internships and placements | Prioritize many tasks (prep, projects, academics), revise topics regularly, stay consistent | Too many things at once; forgets what was studied; last-minute cramming |
| 24ninjas trainee | IBT / JobXperience student already working with Vamsi | Use the same tools daily during training; follow the habits taught in sessions | Uses different apps for each thing; nothing ties back to the training |
| Creator (Vamsi) | Runs 24ninjas and the channel; owns the app | Share useful tools with followers; add new tools over time without rework | No single place to point students to; each new tool should not mean a new app |

## 3. Use Cases / User Journey

| ID | As a… | I want to… | So that… | Priority |
| --- | --- | --- | --- | --- |
| UC-01 | Student | open one home screen and see all tools with today's status | I don't jump between apps | P0 |
| UC-02 | Student | read a short "what and why" card before using a tool | I understand the technique, not just the button | P0 |
| UC-03 | Student | run focus sessions with breaks | I study without burning out | P0 |
| UC-04 | Student | turn a vague goal into a SMART goal | I know exactly what to do and by when | P0 |
| UC-05 | Student | sort my tasks by urgent and important | I work on what matters first | P0 |
| UC-06 | Student | build one small habit and track my streak | I stay consistent | P0 |
| UC-07 | Student | get revision reminders for topics I studied | I don't forget before exams | P0 |
| UC-08 | Student | use the app without internet and without signing up | it works anywhere and my data stays private | P0 |
| UC-09 | Student | back up and restore my data, or move it to a new phone | I don't lose my progress | P0 |
| UC-10 | Student | see one "Today" view across all tools | I know my plan for the day in one glance | P1 |
| UC-11 | Student | install the app on my home screen | it opens like a normal app | P1 |
| UC-12 | Student | switch between light and dark mode | it is easy on my eyes at night | P2 |
| UC-13 | Creator | add a new tool later without changing the rest of the app | the toolkit grows with my content | P0 |

### Primary user journey

1. Student taps the Dojo link shared on the WhatsApp channel or LinkedIn.
2. Home screen opens with the tool tiles. A small prompt suggests "Add to home screen".
3. Student opens the Focus Timer, reads the 3-line Pomodoro card and starts a 25-minute session.
4. App runs the session, alerts at the end and starts the 5-minute break. Session count updates on the home tile.
5. Student adds today's tasks in the Task List and picks a top 3.
6. Next day the student opens Dojo offline; everything is still there. The "Today" view shows tasks, habits to tick and revisions due.
7. After a week, Dojo nudges the student to take a backup and save it to Google Drive or WhatsApp. The goal is complete when the student uses Dojo daily without help.

## 4. Approach / Solutions - Decision Matrix

Option A scores highest (4.05 of 5). Scores are 1-5, where 5 is best: higher means more value, less effort, lower cost or lower risk.

- **Option A:** One installable offline web app (Dojo) with all tools on a single home screen, and a plug-in model so new tools can be added later.
- **Option B:** A separate small web page for each tool, linked from the 24ninjas site.
- **Option C:** No build. Curate and recommend existing third-party apps for each technique.

| Criteria | Weight | Option A | Option B | Option C |
| --- | --- | --- | --- | --- |
| User value | 30% | 5 | 3 | 2 |
| Effort / time to build | 25% | 3 | 4 | 5 |
| Cost | 20% | 4 | 4 | 5 |
| Risk | 25% | 4 | 3 | 2 |
| **Weighted total** | 100% | **4.05** | 3.45 | 3.35 |

Option C scores low on risk because those apps can add ads, need logins, change pricing or collect data, none of which 24ninjas controls.

## 5. Recommended Approach / Solution

### Overview

We go with Option A: Dojo, one offline web app with a single home screen. It gives students one place to learn and use the techniques, and it keeps data private on their phone. Each tool is a self-contained module, so Vamsi can add tools later without reworking the app. The free version stays fully free, with no login and no analytics, and will be open-sourced once it is stable.

**Launch tools (v1).** Each tool has a bulb icon that opens a short tip on the technique behind it.

| # | Tool | Technique it is based on | What the student does | Key v1 features |
| --- | --- | --- | --- | --- |
| 1 | Focus Timer | Pomodoro Technique (Francesco Cirillo) | Works in 25-minute focus blocks with 5-minute breaks; long break after 4 rounds | Start / pause / skip, custom durations, task label per session, vibration + sound alert, screen stays on, daily session count |
| 2 | Goal Builder | SMART goals (George T. Doran, 1981) | Turns a vague goal ("get good at DSA") into a Specific, Measurable, Achievable, Relevant, Time-bound goal | Step-by-step wizard, check per letter, student examples, goal card with deadline and progress bar |
| 3 | Task List | Eisenhower Matrix (urgent vs important) | Sorts tasks into Do now, Schedule, Delegate, Drop | Quick add, tap to move between quadrants, mark done, "top 3 for today" view |
| 4 | Habit Tracker | Atomic Habits (James Clear): habit stacking, 2-minute rule, never miss twice | Builds one small habit at a time, stacked on an existing routine | "After I \_\_\_, I will \_\_\_" template, 2-minute starter version, streak calendar, "never miss twice" nudge |
| 5 | Revision Planner | Spaced repetition (Ebbinghaus forgetting curve) | Logs a topic once and gets revision reminders on day 1, 3, 7, 14 and 30 | Topic list by subject, "due today" view, mark revised, due count on home screen |

Candidates for later tools: Ivy Lee method (6 tasks a day), Eat the Frog, time blocking, Feynman technique, weekly review.

### Functional requirements

| ID | Requirement | Use case | Priority |
| --- | --- | --- | --- |
| FR-01 | Home screen shows every tool as a tile with a one-line live status (e.g. "2 sessions today", "3 revisions due") | UC-01 | P0 |
| FR-02 | Bottom navigation with Home, Today and Settings | UC-01, UC-10 | P0 |
| FR-03 | Each tool has a bulb icon that opens a tip card: technique name, origin and why it works, in 3 lines | UC-02 | P0 |
| FR-04 | Focus Timer as described in the launch tools table. Keeps the screen on during a session and alerts at the end while Dojo is open. No background alerts | UC-03 | P0 |
| FR-05 | Goal Builder wizard that checks each SMART letter and saves the goal with a deadline and progress | UC-04 | P0 |
| FR-06 | Task List with 4 quadrants, quick add, move, done and a top-3 view | UC-05 | P0 |
| FR-07 | Habit Tracker with habit stacking template, 2-minute version, streak calendar and never-miss-twice nudge | UC-06 | P0 |
| FR-08 | Revision Planner that schedules revisions on day 1, 3, 7, 14 and 30 and shows what is due today | UC-07 | P0 |
| FR-09 | Whole app works offline after the first visit, with no login or sign-up | UC-08 | P0 |
| FR-10 | One-tap backup to a file, shareable to Google Drive, WhatsApp or Files; restore by picking the file | UC-09 | P0 |
| FR-11 | Backup reminder when the last backup is older than 14 days, and after milestones like a new goal or a 7-day streak | UC-09 | P1 |
| FR-12 | "Today" view that combines top 3 tasks, habits to tick and revisions due | UC-10 | P1 |
| FR-13 | "Add to home screen" prompt after the student's first real use | UC-11 | P1 |
| FR-14 | Light and dark mode | UC-12 | P2 |
| FR-15 | Tools are plug-in modules: a new tool is added through one registry entry, can be hidden or marked "New", and keeps its own data separate | UC-13 | P0 |

### Non-functional requirements

**Offline and data protection.** All data stays on the student's phone, in browser storage. Browsers can clear this storage, so Dojo protects it in three layers:

1. **Protected storage.** Dojo asks the browser to mark its storage as "persistent", so it is not cleared automatically when the phone is low on space. Dojo asks after the student installs the app or saves their first item, not on the first visit. Settings shows the status ("Storage: Protected").
2. **Home screen install.** Dojo encourages students to install it on the home screen. This helps the browser protect storage, and on iPhone it avoids Safari's clearing of sites not opened for 7 days (likely, but not officially documented by Apple). Note: on iPhone the installed app starts with empty storage, separate from Safari, so students restore from a backup.
3. **Backup file the student owns.** This is the real safety net, because students may clear browser data, reinstall the browser or change phones. One-tap backup creates a small file that can be saved to Google Drive, WhatsApp "message yourself" or Files. Restore means picking that file. No 24ninjas server is involved.

**Privacy.** No login, no accounts, and no analytics or tracking code in the free version. No student content is ever sent anywhere.

**Supported devices.** Designed for Android phones on Chrome first (360 px wide and up), and also works on iPhone (Safari), tablets and desktop browsers.

**Mobile usability.** Thumb-friendly layout with key actions in the bottom half and tap targets of at least 44 px. Readable text sizes and good colour contrast for accessibility.

**Performance.** Fast to load on mobile data and smooth on budget Android phones. Works fully in airplane mode after the first visit.

**Extensibility.** A new tool must not change or break existing tools or their data.

### Future scope

A Pro version for 24ninjas trainees, with personalization, special wallpapers and other digital products. Details to be planned after the free version is stable.

### Open questions

- [ ] Final product name: "Dojo" alone or "Ninja Dojo", and the web address - Vamsi - due date to be set
- [ ] Should backup reminders be time-based (every 14 days), milestone-based, or both - Vamsi - due date to be set
- [ ] Open-source licence and what counts as "stable" before release - Vamsi - due date to be set
- [ ] English only, or Telugu / Hindi later - Vamsi - due date to be set

## A. Market / Compete *(Optional)*

Students today stitch together single-purpose apps. Dojo's difference is one place, proven techniques explained, no login and no tracking.

| Competitor | Strengths | Weaknesses | How we differ |
| --- | --- | --- | --- |
| Standalone focus timer apps (e.g. Forest) | Polished, fun focus experience | One technique only; paid features or ads | Focus Timer is one of several tools, fully free |
| Habit tracker apps (e.g. Habitica) | Strong streaks and gamification | Needs an account; not built around Atomic Habits ideas | No account; habit stacking and 2-minute rule built in |
| Task managers (e.g. Todoist, TickTick) | Powerful task lists, sync across devices | Needs an account; Eisenhower is a workaround, not the default; built for working people | Task List sorts by urgent and important by default; made for students |
| Notion / spreadsheet templates | Flexible and free | Setup effort; clumsy on mobile; needs an account | Ready to use on a phone in seconds |
