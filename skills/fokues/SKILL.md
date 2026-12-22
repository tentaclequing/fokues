---
name: fokues
description: Add tasks to foküs, a small focus app at https://fokues.app, and start its focus timer. Use when someone asks you to put something on their foküs list, plan their day in foküs, break a task into steps there, or start a focus session.
license: MIT
---

# foküs

foküs keeps tasks only in the person's browser. There is no account, no server and no API. You add tasks by building a link. When the person opens it, foküs shows what is in it, and nothing is added until they click a button.

You can't read, change or tick off what is already on their list. If you need to know, ask them.

## Build the link

Start with `https://fokues.app/#add?` and append the tasks. Everything after `#` stays in the browser and is not sent to the website.

| Part | Meaning | Limit |
|---|---|---|
| `task` | Name of the task. Starts a new task. | 20 per link, 300 characters |
| `minutes` | Planned time in whole minutes | 1 to 1440 |
| `step` | One small step. Repeat it for more. | 20 per task, 300 characters |
| `note` | Anything worth keeping with the task | 1000 characters |
| `list` | `today` (default) or `later` | |
| `start=1` | Offers to start the timer on the first task for today | once per link |

`minutes`, `step`, `note` and `list` belong to the `task` before them. Percent-encode every value: a space is `%20`, `&` is `%26`, `#` is `%23`, `+` is `%2B`.

One task:

```text
https://fokues.app/#add?task=Water%20the%20plants&minutes=10
```

Two tasks, the first with steps, and an offer to start:

```text
https://fokues.app/#add?task=Write%20the%20report&minutes=25&step=Open%20the%20notes&step=Write%20three%20bullet%20points&task=Call%20the%20dentist&list=later&start=1
```

## Hand it over

- Show the person the link, or open it in their browser if they asked you to and you can.
- It has to be the browser in which they use foküs. Every browser has its own list.
- They choose "Add to my list", "Add and start" or "Not now". Don't click for them, and don't say the tasks were added until they tell you so.
- Opening the same link twice offers the same tasks twice.

## Good tasks

- Use the person's own words. Add only what they asked for or agreed to.
- Begin with a verb and keep it short.
- Add minutes only if they gave a time or agreed to your estimate.
- Offer steps when a task feels big. The first one should be small enough to do straight away.
- A few tasks for today are better than a long list. The rest can go to `later`.
- Leave out passwords, health details and other private things: links end up in chat logs and browser history.
