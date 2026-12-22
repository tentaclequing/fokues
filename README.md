# foküs

A small personal task app: one task at a time, optionally linked to a long-term goal. Written in small letters; "fokues" in folders, file names and web addresses. The name is set in `app/config.js`. Scope and build order: [SPEC.md](SPEC.md).

## Use it
Open https://fokues.app/ and, if you like, install it from there. Every push to `main` publishes the `app/` folder.

## Start it on your own computer
`bash ~/work/fokues/start.sh`, then open http://localhost:8137/. Only this computer can reach it.

Tasks are stored in the browser you use, for that exact address. Another browser starts empty. Move data with Backup.

## Files
- `app/logic.js`: rules and data, no page code
- `app/app.js`, `app/app.css`, `app/index.html`: the interface
- `app/watch.js`: the sand watch, in the focus window and on the big Focus page
- `app/face.js`: the little face on "I'm stuck"
- `app/chime.js`: sound and notification when time is up; `app/ticker.js`: steady clock in the background
- `app/look.js`: dark, light or Calm; `app/calm.css`: Calm, the quiet look for sensory overload
- `app/privacy.html` and `app/de/privacy/`: privacy page in English and in German (the binding one)
- `app/pwa.js`, `app/sw.js`, `app/manifest.webmanifest`, `app/icons/`: installing and offline use
- `app/neon-blocks.css`, `app/fonts/`: Neon Blocks template

No build step, no dependencies. The app loads its own files and contacts nobody else.

After changing anything in `app/`, run `node scripts/stamp.js`. Installed copies then notice the new version.

## Logo
`logos/` holds the logos (`word-*.svg`) and the symbols for the browser tab (`tab-*.svg`).
- `node scripts/logo.js 4`: one dot in the u, one above, with its own u in the tab (in use)
- `node scripts/logo.js 12`: normal ü with one dot in colour, with the smile (`tab-10.svg`) in the tab
- `node scripts/logo.js 4 10`: any logo with any tab symbol

## Use it with an AI agent
foküs has no AI inside, but your own agent can prepare tasks for you. Point it to [skills/fokues/SKILL.md](skills/fokues/SKILL.md). It makes a link, foküs shows you what is in it, and you decide whether to add it.

## Licence
You may use foküs, also at work, from the address where it is offered. You may not change it, pass it on or sell it. The exact terms: [LICENSE.md](LICENSE.md) and [EXTRA-PERMISSION.md](EXTRA-PERMISSION.md). The agent instructions in `skills/fokues` are free to use, change and share under the [MIT licence](skills/fokues/LICENSE).

## Tests
- `node --test tests/logic.test.js`
- `PLAYWRIGHT=/path/to/playwright-core node tests/browser.test.js` (needs Google Chrome)
