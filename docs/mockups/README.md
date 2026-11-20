# Dojo mockups

Reference screens for Dojo, designed at 390 x 844 (Android Chrome). Live canvas: https://claude.ai/artifact/1QLJDBJTXEhyLzcan4Xr4L

These files are design references, not app code. They were made on a design canvas, so they use its template syntax (`<x-dc>`, `{{ ... }}`, `<sc-for>`, `<sc-if>`) and will not render on their own. Read them for layout, copy, spacing and colours; build the real screens in `src/` with React + Tailwind.

| File | Screen | Route in the app |
| --- | --- | --- |
| Main.dc.html | Home: tool cards (Focus Timer full width, then a 2x2 grid), footer line | `/` |
| Today.dc.html | Today: top 3 tasks, habit, revisions due, focus summary | `/today` |
| Settings.dc.html | Settings: dark mode, install, keep screen on, sound, storage status, backup, restore, reminder | `/settings` |
| FocusTimer.dc.html | Focus Timer, with its bulb tip shown open | `/tools/focus-timer` |
| SmartGoal.dc.html | Goal Builder (SMART wizard, step 3 of 5) | `/tools/goal-builder` |
| PriorityMatrix.dc.html | Task List (Eisenhower 2x2) | `/tools/task-list` |
| HabitBuilder.dc.html | Habit Tracker (habit stack, streak, month calendar) | `/tools/habit-tracker` |
| RevisionPlanner.dc.html | Revision Planner (day 1, 3, 7, 14, 30) | `/tools/revision-planner` |

Notes:
- The browser address bar at the top of each mockup is Chrome's, not part of the app.
- The bulb button on each tool page opens a tip card with the technique name, origin and a short explanation.
- Data shown (tasks, topics, dates) is sample data.
