/* Run: PLAYWRIGHT=/path/to/playwright-core SHOTS=/tmp/dir node tests/browser.test.js   (uses installed Google Chrome, serves app/ itself) */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright-core");
const ROOT = path.join(__dirname, "../app"), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".ttf": "font/ttf" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }); r.end(e ? "" : d); }); });
(async () => {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok));
  const URL0 = `http://localhost:${server.address().port}/`, b = await chromium.launch({ channel: "chrome" });
  const problems = [], outside = [], step = m => console.log("ok  " + m);
  const newPage = async opt => { const c = await b.newContext({ acceptDownloads: true, ...opt }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on("pageerror", e => problems.push(String(e))); p.on("console", m => { if (m.type() === "error") problems.push(m.text()); }); c.on("request", q => { if (!/^(http:\/\/localhost|blob:|data:)/.test(q.url())) outside.push(q.url()); }); return p; };
  const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: path.join(process.env.SHOTS, n + ".png"), fullPage: true });
  const titles = p => p.locator("#list-today .title").allTextContents(), active = p => p.evaluate(() => document.activeElement.id || document.activeElement.dataset.f || document.activeElement.tagName);
  /* Text contrast of every visible text element against its nearest background. */
  const contrast = p => p.evaluate(() => { const lum = c => { const v = c.map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, nums = s => s.match(/[\d.]+/g).map(Number), bad = []; document.querySelectorAll("body *").forEach(e => { if (!e.checkVisibility() || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; let x = e, bg; do { bg = nums(getComputedStyle(x).backgroundColor); x = x.parentElement; } while (x && bg[3] === 0); if (bg[3] === 0) return; const a = lum(nums(getComputedStyle(e).color).slice(0, 3)), c = lum(bg.slice(0, 3)), r = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (r < 4.5) bad.push(e.className + ":" + e.textContent.slice(0, 20) + " " + r.toFixed(2)); }); return bad; });
  try {
    const p = await newPage({ viewport: { width: 1200, height: 900 }, colorScheme: "light" });
    await p.goto(URL0);
    assert.equal(await p.getAttribute("html", "data-theme"), "dark"); assert.equal(await p.locator(".task").count(), 0); await shot(p, "1-empty"); step("starts empty and dark");
    for (const t of ["Alpha", "Beta", "<img src=x onerror=alert(1)>"]) { await p.keyboard.type(""); await p.fill("#new-today", t); await p.press("#new-today", "Enter"); }
    assert.deepEqual(await titles(p), ["Alpha", "Beta", "<img src=x onerror=alert(1)>"]); assert.equal(await active(p), "new-today"); step("adding by keyboard keeps the cursor in place; HTML stays text");
    await p.click("nav >> text=Goals"); await p.fill("#new-goal", "Goal one"); await p.press("#new-goal", "Enter"); await shot(p, "2-goals"); assert.deepEqual(await contrast(p), []);
    await p.click("nav >> text=Tasks"); await p.click("#list-today .open-task >> nth=1");
    await p.fill("#list-today input[type=number]", "25"); await p.click(".chip"); assert.match(await p.textContent("#list-today .meta >> nth=1"), /Goal one.*25 min/); step("time and goal in the row, one tap for the goal");
    await p.fill("#list-today .edit input[type=text]", "Beta changed"); await p.click("[data-f^=up-]"); assert.equal((await titles(p))[0], "Beta changed"); assert.match(await active(p), /^up-/); step("clicking a button right after typing works, and keyboard focus stays on it");
    await p.click("[data-f^=down-]"); await shot(p, "3-tasks"); assert.deepEqual(await contrast(p), []); await p.click("#goals-first"); assert.equal((await titles(p))[0], "Beta changed"); assert.equal(await p.isVisible("#goals-first"), false); step("goal tasks first");
    await p.click("#status >> text=Undo"); assert.equal((await titles(p))[0], "Alpha"); await p.click("#goals-first"); step("undo");
    assert.match(await p.textContent("#totals"), /^25 min, done by .+ \+ 2 without a time$/);
    await p.reload(); assert.equal((await titles(p))[0], "Beta changed"); step("survives a reload");
    await p.locator("#list-today .task >> nth=2").dragTo(p.locator("#list-today .task >> nth=0")); assert.match((await titles(p))[0], /img/); step("drag to reorder");
    await p.click("#list-today .open-task >> nth=0"); await p.click("text=Move to Later"); assert.equal((await titles(p)).length, 2); assert.equal((await p.textContent("#count-later")).trim(), "1"); step("move to Later");
    await p.click("#go-focus"); await p.waitForSelector("#view-focus h1"); assert.equal(await p.textContent("#view-focus h1"), "Beta changed"); assert.equal(await p.isVisible(".top"), false);
    await p.click("[data-f=run]"); assert.equal(await active(p), "run"); await p.waitForTimeout(2300);
    assert.equal(await p.locator("[data-clock]").count(), 0); assert.doesNotMatch(await p.title(), /\d:\d/); const look = (x, q, k) => x.evaluate(([q, k]) => getComputedStyle(document.querySelector(q))[k], [q, k]), sand = async (x, q) => Number((await look(x, q, "transform")).match(/[-\d.]+/g)[5]);
    const s1 = await sand(p, ".sandtop"); await p.waitForTimeout(1200); assert.ok(await sand(p, ".sandtop") > s1, "sand does not sink"); assert.notEqual(await look(p, ".sandtop", "display"), "none"); assert.equal(await look(p, ".fall", "visibility"), "visible"); assert.equal(await look(p, ".sway", "animationPlayState"), "running");
    await p.click("[data-f=showtime]"); assert.equal(await active(p), "showtime"); step("time is hidden until asked for, the sand sinks and falls"); assert.match(await p.title(), /^24:[45]\d /); assert.match(await p.textContent("[data-clock]"), /^24:[45]\d$/); await shot(p, "4-focus"); assert.deepEqual(await contrast(p), []); step("focus shows one task and the timer runs");
    const [small] = await Promise.all([p.context().waitForEvent("page"), p.click("[data-f=float]")]).catch(() => [null]);
    if (small) {
      await small.waitForSelector(".watch.running"); await small.waitForTimeout(400); await shot(small, "5-small");
      assert.match(await small.textContent(".watch .clock"), /^24:[45]\d$/); assert.match(await small.getAttribute(".watch", "aria-label"), /^Pause: Beta changed, 25 min left of 25 min$/);
      assert.equal(await small.textContent(".watch .what"), "Beta changed");
      for (const [width, height] of [[160, 200], [700, 500], [240, 340]]) { await small.setViewportSize({ width, height }); await small.waitForTimeout(100); await shot(small, "5-small-" + width); assert.ok(await small.evaluate(() => { const r = document.querySelector(".watch").getBoundingClientRect(), t = document.querySelector(".watch .what").getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && t.bottom <= innerHeight && r.right <= innerWidth; }), "watch is cut off at " + width); }
      await small.click(".watch"); assert.equal(await p.textContent("[data-f=run]"), "Start"); assert.ok(await small.isVisible(".asleep")); await shot(small, "5b-asleep");
      assert.ok(await p.isVisible(".stage .asleep")); assert.equal(await look(p, ".fall", "visibility"), "hidden"); assert.notEqual(await look(p, ".sway", "transform"), "matrix(1, 0, 0, 1, 0, 0)", "wave jumped back on pause");
      await small.press(".watch", "Enter"); assert.ok(!(await small.isVisible(".asleep")));
      /* Jump ahead by moving the start back: half the time, then past the end. */
      const ago = async min => { await p.evaluate(m => { const s = JSON.parse(localStorage.getItem("focuspocus.data")); s.tasks.forEach(t => { if (t.id === s.focus.taskId) t.spentMs = m * 60000; }); s.focus.startedAt = Date.now(); const v = JSON.stringify(s); localStorage.setItem("focuspocus.data", v); dispatchEvent(new StorageEvent("storage", { key: "focuspocus.data", newValue: v })); }, min); await p.waitForTimeout(1300); };
      await ago(12.5); await shot(p, "4b-half"); await shot(small, "5c-half"); assert.deepEqual(await contrast(p), []);
      await ago(25.2); assert.ok(await small.isVisible(".smile")); assert.equal(await small.isVisible(".gear"), false);
      await ago(26); await shot(p, "4c-over"); await shot(small, "5d-over"); assert.match(await small.textContent(".watch .clock"), /^\+1:0\d$/); assert.ok(await small.isVisible(".smile")); assert.match(await p.textContent("[data-label]"), /over 25 min/); assert.ok(await small.isVisible(".gear")); assert.equal(await look(p, ".fall", "visibility"), "hidden");
      const low = await sand(p, ".water"); await ago(38); await shot(p, "4d-dive"); await shot(small, "5e-dive"); assert.ok(await sand(p, ".water") < low - 50, "water does not rise"); assert.ok(await p.isVisible(".high")); await ago(60); await shot(small, "5f-full"); await ago(26);
      await p.click("[data-f=float]"); await p.waitForTimeout(200); assert.equal(await p.textContent("[data-f=float]"), "Small window"); step("sand watch shows and controls the same timer: sleeps when paused, smiles when time is up, then dives as the water rises");
    } else { problems.push("small window did not open"); }
    await p.click("[data-f=skip]"); assert.equal(await p.textContent("#view-focus h1"), "Alpha"); assert.equal(await p.textContent("[data-f=run]"), "Pause"); await p.waitForTimeout(1200); assert.equal(await sand(p, ".sandtop"), 40); assert.equal(await p.isVisible(".gear"), false); step("without minutes the sand stays full");
    await p.click("[data-f=done]"); assert.equal(await p.textContent("#view-focus h1"), "Beta changed"); assert.equal(await p.textContent("[data-f=run]"), "Start"); await p.click("[data-f=done]"); assert.equal(await p.textContent(".focusbox h1"), "All done"); step("skip, done, all done");
    await p.click("[data-f=leave]"); await p.click("#done summary"); await p.click("#later summary"); await shot(p, "6-done-later"); assert.deepEqual(await contrast(p), []);
    await p.click("nav >> text=Backup"); await shot(p, "7-backup"); const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#export")]); const file = await dl.path(); assert.equal(JSON.parse(fs.readFileSync(file)).tasks.length, 3);
    await p.setInputFiles("#import", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") }); assert.match(await p.textContent("#status"), /not a backup/);
    const q = await newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }); await q.goto(URL0 + "#backup"); await q.setInputFiles("#import", { name: "b.json", mimeType: "application/json", buffer: fs.readFileSync(file) }); assert.match(await q.textContent("#status"), /3 tasks, 1 goals/); step("backup moves to a second device; a wrong file changes nothing");
    await q.click("nav >> text=Tasks"); await q.fill("#new-today", "A rather long task title that has to wrap on a phone screen"); await q.press("#new-today", "Enter"); await q.click("#list-today .open-task"); await shot(q, "8-phone");
    for (const v of ["tasks", "goals", "backup", "focus"]) { await q.goto(URL0 + "#" + v); await q.waitForTimeout(100); assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), v + " scrolls sideways"); } await shot(q, "9-phone-focus"); step("fits a 360 px phone");
    await p.click("nav >> text=Tasks"); await p.click("#theme"); assert.equal(await p.getAttribute("html", "data-theme"), "light"); await p.mouse.move(5, 500); await shot(p, "10-light"); assert.deepEqual(await contrast(p), []);
    await p.fill("#new-today", "Light"); await p.press("#new-today", "Enter"); await p.click("#go-focus"); await p.waitForSelector(".stage"); assert.ok(await p.isVisible("[data-clock]"), "choice to show the time is remembered"); await shot(p, "11-light-focus"); assert.deepEqual(await contrast(p), []);
    const [lit] = await Promise.all([p.context().waitForEvent("page"), p.click("[data-f=float]")]); await lit.waitForSelector(".watch"); await lit.waitForTimeout(300); await shot(lit, "12-light-small"); await p.click("[data-f=float]"); step("light mode");
    await p.emulateMedia({ reducedMotion: "reduce" }); await p.click("[data-f=run]"); await p.waitForTimeout(200); assert.deepEqual(await p.evaluate(() => document.getAnimations().filter(a => a.playState === "running").length), 0); step("no movement when the system asks for less motion");
    await p.evaluate(() => localStorage.setItem("focuspocus.data", "{broken")); await p.reload(); assert.match(await p.textContent("#status"), /could not be read/); assert.equal(await p.evaluate(() => localStorage.getItem("focuspocus.data.damaged")), "{broken"); step("damaged data is kept aside");
    assert.deepEqual(problems, []); assert.deepEqual(outside, []); step("no errors, nothing sent anywhere");
  } finally { console.log(problems); await b.close(); server.close(); }
})().catch(e => { console.error("FAILED", e); process.exit(1); });
