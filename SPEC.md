# foküs: one-page spec

Status: approved 2026-12-22. Part 1 of the build order is built. Renamed from "Focuspocus" to "foküs" on 2026-12-22 ("fokues" where ü can cause trouble).

## Why
Most task apps grow into projects, milestones and settings, and then get abandoned. This one stays simple: see one task, do it, and know which long-term goal it helps.

## Principles
- The app starts empty. Tasks, goals, names and colours are the user's own and can be changed at any time.
- Adding a task needs only a title. Everything else is optional.
- Extra help appears only when asked for.
- No projects, milestones, AI tab or tracking.
- Own code, design, icons and wording. Nothing is copied from Forget or Goblin Tools.

## What it does
1. **Tasks:** add, edit, reorder, complete and delete. Optional minutes and a short note.
2. **Today and Later:** two lists, with total time and expected finish time for Today.
3. **Goals:** create, rename, recolour and remove. A task can be linked to a goal with one tap, and linked tasks can be brought forward.
4. **Focus:** shows only the current task and its timer, with pause, done and skip. A sand watch with a face shows the time passing, with the task name under it; the number is shown only on request. Over time the watch slowly fills with water and the face goes diving. On the computer the watch can also be a small floating window.
5. **"I'm stuck":** breaks a task into subtasks, only on demand. Three short questions, one at a time; each answer becomes a step. Steps can always be typed by hand. Focus shows only the current step.

## "I'm stuck" options (chosen once in settings)
| Option | Behaviour |
|---|---|
| No AI (default) | Short prompts help the user find their own subtasks |
| Brave or Google | Opens their AI with "Divide this task into sub tasks: "task-name"". The user pastes the answer back, and each line becomes a subtask |
| Own model (later) | Uses the user's API key and adds subtasks directly |

The wording and links are editable, because the search links could change. The app says clearly when a task name will leave the device.

## Look
Dark, calm, one narrow column, few icons. Keyboard and screen reader friendly (WCAG 2.1 AA), respects reduced motion, and never relies on colour alone.

## Where it runs
One web app for computer and phone, installable on the home screen and usable offline. Data stays on the user's devices, with export and import.

## Build order
1. Tasks, Today and Later, goals, Focus
2. "I'm stuck" with prompts, then Brave and Google
3. Phone install and offline use
4. Sync between computer and phone, after a security review
5. Own model

## Decide later
- Where sync runs
- Floating window: test whether it stays on top in the user's browser

## Parked
- Dragging an email in to create a task
