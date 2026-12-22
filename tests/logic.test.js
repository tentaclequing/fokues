const test = require("node:test"), assert = require("node:assert/strict");
const L = require("../app/logic.js");
const T0 = 1_800_000_000_000, MIN = 60000;
const setup = (...names) => { const s = L.empty(); return [s, ...names.map(n => L.addTask(s, n, "today"))]; };
const names = (s, list = "today") => L.open(s, list).map(t => t.title).join("");

test("a task needs only a title", () => {
  const [s, a] = setup(" A ");
  assert.equal(a.title, "A"); assert.equal(a.minutes, null); assert.equal(L.addTask(s, "  "), null);
});
test("moving keeps order and stops at the ends, also with done tasks between", () => {
  const [s, a, b, c] = setup("A", "B", "C");
  assert.equal(L.move(s, a.id, 1), true); assert.equal(names(s), "BAC");
  assert.equal(L.move(s, a.id, 1), true); assert.equal(names(s), "BCA");
  assert.equal(L.move(s, a.id, 1), false);
  L.setDone(s, c.id, true, T0); L.move(s, a.id, -1); assert.equal(names(s), "AB");
});
test("goal tasks come first, otherwise order is kept", () => {
  const [s, , b, , d] = setup("A", "B", "C", "D"), g = L.addGoal(s, "G", "#00ff00");
  L.editTask(s, d.id, { goalId: g.id }); L.editTask(s, b.id, { goalId: g.id });
  assert.equal(L.goalsAreFirst(s, "today"), false); L.goalsFirst(s, "today");
  assert.equal(names(s), "BDAC"); assert.equal(L.goalsAreFirst(s, "today"), true);
});
test("removing a goal keeps its tasks", () => {
  const [s, a] = setup("A"), g = L.addGoal(s, "G"); L.editTask(s, a.id, { goalId: g.id }); L.removeGoal(s, g.id);
  assert.equal(a.goalId, null); assert.equal(names(s), "A");
});
test("timer counts, pauses, and skip keeps it running for the next task", () => {
  const [s, a, b] = setup("A", "B"); L.openFocus(s); L.start(s, T0);
  L.pause(s, T0 + 5 * MIN); assert.equal(L.spent(s, a.id, T0 + 9 * MIN), 5 * MIN);
  L.start(s, T0 + 10 * MIN); L.skip(s, T0 + 12 * MIN);
  assert.equal(a.spentMs, 7 * MIN); assert.equal(s.focus.taskId, b.id); assert.equal(s.focus.startedAt, T0 + 12 * MIN);
  L.skip(s, T0 + 13 * MIN); assert.equal(s.focus.taskId, a.id);
});
test("done moves focus on, but waits for Start", () => {
  const [s, a, b] = setup("A", "B"); L.openFocus(s); L.start(s, T0); L.setDone(s, a.id, true, T0 + MIN);
  assert.equal(a.spentMs, MIN); assert.deepEqual(s.focus, { taskId: b.id, startedAt: null });
  L.setDone(s, b.id, true, T0); assert.equal(s.focus, null);
});
test("steps: in order, first open one is current, inserted before a given step", () => {
  const [s, a] = setup("A"), t = () => a.steps.map(x => x.title).join("");
  assert.equal(L.currentStep(a), null); assert.equal(L.addStep(s, a.id, "  "), null);
  const x = L.addStep(s, a.id, " X "), z = L.addStep(s, a.id, "Z", null); L.addStep(s, a.id, "Y", z.id); assert.equal(t(), "XYZ");
  L.editStep(s, a.id, x.id, { done: true }); assert.equal(L.currentStep(a).title, "Y");
  assert.equal(L.moveStep(s, a.id, z.id, -1), true); assert.equal(t(), "XZY"); assert.equal(L.moveStep(s, a.id, x.id, -1), false);
  L.editStep(s, a.id, z.id, { title: " " }); assert.equal(z.title, "Z"); L.removeStep(s, a.id, z.id); assert.equal(t(), "XY");
  L.addStep(s, a.id, "Q", z.id); assert.equal(t(), "XYQ");
});
test("steps survive a backup; older backups without steps still load; broken steps are dropped", () => {
  const [s, a] = setup("A"); L.addStep(s, a.id, "one"); L.editStep(s, a.id, a.steps[0].id, { done: true });
  assert.deepEqual(L.normalise(L.clone(s)).tasks[0].steps, a.steps);
  const old = L.clone(s); delete old.tasks[0].steps; assert.deepEqual(L.normalise(old).tasks[0].steps, []);
  const bad = L.clone(s); bad.tasks[0].steps = [null, 5, { title: "" }, { title: "ok", id: a.id }]; const n = L.normalise(bad).tasks[0].steps;
  assert.equal(n.length, 1); assert.notEqual(n[0].id, a.id); assert.equal(n[0].done, false);
});
test("deleting or postponing the current task ends focus", () => {
  const [s, a, b] = setup("A", "B"); L.openFocus(s); L.place(s, a.id, "later", null, T0); assert.equal(s.focus, null);
  L.openFocus(s); L.removeTask(s, b.id, T0); assert.equal(s.focus, null);
});
test("sleep is not counted as work", () => {
  const [s, a] = setup("A"); L.openFocus(s); L.start(s, T0);
  assert.equal(L.recover(s, T0 + 10 * MIN, T0 + 12 * MIN), false);
  assert.equal(L.recover(s, T0 + 10 * MIN, T0 + 600 * MIN), true);
  assert.equal(a.spentMs, 10 * MIN); assert.equal(s.focus.startedAt, null);
});
test("totals subtract time already spent and ignore Later", () => {
  const [s, a, b] = setup("A", "B", "C"); L.addTask(s, "L", "later").minutes = 90;
  L.editTask(s, a.id, { minutes: "30" }); L.editTask(s, b.id, { minutes: 45 }); a.spentMs = 10 * MIN;
  assert.deepEqual(L.totals(s, T0), { minutes: 65, untimed: 1, end: T0 + 65 * MIN });
  assert.equal(L.duration(65), "1 h 5 min"); assert.equal(L.duration(60), "1 h"); assert.equal(L.clock(3725000), "1:02:05");
});
test("minutes accept only sensible numbers", () => {
  const [s, a] = setup("A");
  for (const [v, want] of [["", null], ["0", null], ["-5", null], ["x", null], [99999, 1440], ["12.4", 12]]) { L.editTask(s, a.id, { minutes: v }); assert.equal(a.minutes, want); }
});
test("backup survives a round trip; bad files are refused or cleaned", () => {
  const [s, a] = setup("A"), g = L.addGoal(s, "G", "#123456"); L.editTask(s, a.id, { goalId: g.id, minutes: 5, note: "n" });
  assert.deepEqual(L.normalise(L.clone(s)), s);
  for (const bad of [null, [], {}, { version: 2, tasks: [], goals: [] }]) { assert.throws(() => L.normalise(bad)); }
  const c = L.normalise({ version: 1, goals: [{ id: "g", name: "G", color: "url(x)" }], tasks: [null, { title: 5 }, { id: "same", title: "A", goalId: "gone" }, { id: "same", title: "B", spentMs: -1 }], focus: { taskId: "nope" } });
  assert.equal(c.tasks.length, 2); assert.notEqual(c.tasks[0].id, c.tasks[1].id); assert.equal(c.tasks[0].goalId, null); assert.equal(c.goals[0].color, "#dcff3e"); assert.equal(c.focus, null);
});

test("links offer tasks, within limits, and the examples in SKILL.md work", () => {
  const o = L.readLink("#add?minutes=3&task=A%20%26%20B&minutes=25&step=one&step=%20&step=two&note=n%0Am&task=C&list=later&x=1&start=1");
  assert.deepEqual(o, { tasks: [{ title: "A & B", list: "today", minutes: 25, note: "n\nm", steps: ["one", "two"] }, { title: "C", list: "later", minutes: null, note: "", steps: [] }], start: true, more: false });
  for (const bad of ["", "#add", "#add?", "#add?task=", "#add?task=%20", "#tasks?task=A", "#add?step=x"]) assert.equal(L.readLink(bad).tasks.length, 0, bad);
  assert.equal(L.readLink("#add?task=a%E2%80%AEb%00c").tasks[0].title, "a b c"); assert.equal(L.readLink("#add?task=%ZZ&minutes=-4").tasks[0].minutes, null);
  assert.equal(L.readLink("#add?task=A&list=later&start=1").start, false);
  const many = L.readLink("#add?" + "task=x&".repeat(25)); assert.equal(many.tasks.length, 20); assert.equal(many.more, true);
  const steps = L.readLink("#add?task=x" + "&step=y".repeat(25)); assert.equal(steps.tasks[0].steps.length, 20); assert.equal(steps.more, true);
  const [s, a] = setup("Old"); L.openFocus(s); L.start(s, 1000); L.addOffer(s, o, true, 61000);
  assert.equal(a.spentMs, 60000); assert.deepEqual(s.tasks.map(t => [t.title, t.list, t.steps.length]), [["Old", "today", 0], ["A & B", "today", 2], ["C", "later", 0]]); assert.deepEqual(s.focus, { taskId: s.tasks[1].id, startedAt: 61000 }); assert.deepEqual(L.normalise(L.clone(s)), s);
  const urls = require("fs").readFileSync(require("path").join(__dirname, "../skills/fokues/SKILL.md"), "utf8").match(/https:\/\/fokues\.app\/#add\?task\S+/g);
  assert.deepEqual(urls.map(u => { const r = L.readLink(new URL(u).hash); return [r.tasks.length, r.start]; }), [[1, false], [2, true]]);
});

test("the offline helper knows the current files", () => {
  const s = require("../scripts/stamp.js"), fs = require("fs"), path = require("path"), app = path.join(__dirname, "../app");
  assert.equal(s.current, s.version, "run: node scripts/stamp.js");
  const all = fs.readdirSync(app, { recursive: true }).map(f => f.split(path.sep).join("/")).filter(f => fs.statSync(path.join(app, f)).isFile() && !["sw.js", "fonts/OFL.txt"].includes(f));
  assert.deepEqual([...s.files].sort(), all.sort());
});
