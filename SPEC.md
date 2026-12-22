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
4. **Focus:** on a computer, Focus opens a small focus window next to whatever the user is doing. It shows a sand watch with a face, the task or its current step, and the time if wanted. Its buttons (Pause, Done, Skip, "I'm stuck") show only when needed. Over time the watch slowly fills with water and the face goes diving. Phones, and browsers that block the window, get the same as a full page.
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

The very first screen asks for a look: Dark, Light or Calm. One button in the header opens the same choice later. When time is up foküs plays a sound (a distant church bell in Dark, little bells in Light, a soft bowl in Calm), again after 2 and 10 minutes unless the user reacts, and can show a notification. The timer carries on. Both are set on the same page as the look.

**Calm** is for moments of sensory overload: greys, one touch of lavender per screen, no outlines, no movement, minutes instead of a ticking clock, one drop of sand every five minutes, and a relaxed face. It uses dark or light greys, whichever was used last.

## Where it runs
One web app for computer and phone, installable on the home screen and usable offline. Data stays on the user's devices, with export and import.

## Build order
1. Tasks, Today and Later, goals, Focus
2. "I'm stuck" with prompts, then Brave and Google
3. Phone install and offline use
4. Links that let a person's own agent add tasks and start the timer, always confirmed by the person, with a `SKILL.md`
5. Sync between computer and phone, after a security review
6. Own model

## Ideas to work out
**Pomodoro timer**, and above all a reverse one for when people are really stuck:
- Pomodoro: work for 25 minutes, then take a 5 minute break
- Reverse: work for 5 minutes, then take a 25 minute break
- Name of the reverse one: "domoporo" (favourite so far), "pomoreverso" or "arriabbata"
- Open: how and where to show it, and how people start it

## Decide later
- Where sync runs
- Floating window: test whether it stays on top in the user's browser

## Parked
- Dragging an email in to create a task
