# foküs

A small personal task app: one task at a time, optionally linked to a long-term goal. Written in small letters; "fokues" in folders, file names and web addresses. The name is set in `app/config.js`. Scope and build order: [SPEC.md](SPEC.md).

## Start
`bash ~/work/fokues/start.sh`, then open http://localhost:8137/. Only this computer can reach it.

Tasks are stored in the browser you use, for that exact address. Another browser starts empty. Move data with Backup.

## Files
- `app/logic.js`: rules and data, no page code
- `app/app.js`, `app/app.css`, `app/index.html`: the interface
- `app/watch.js`: the sand watch, in the focus window and on the big Focus page
- `app/face.js`: the little face on "I'm stuck"
- `app/chime.js`: sound and notification when time is up; `app/ticker.js`: steady clock in the background
- `app/look.js`: dark, light or Calm; `app/calm.css`: Calm, the quiet look for sensory overload
- `app/neon-blocks.css`, `app/fonts/`: Neon Blocks template

No build step, no dependencies, no network requests.

## Tests
- `node --test tests/logic.test.js`
- `PLAYWRIGHT=/path/to/playwright-core node tests/browser.test.js` (needs Google Chrome)
