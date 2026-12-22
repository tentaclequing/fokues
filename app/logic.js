/* State and rules, without any page code. Used by the app and by the tests. */
(function (root) {
  "use strict";
  var VERSION = 1, MAX_MINUTES = 1440, GAP_MS = 5 * 60 * 1000, MAX_STEPS = 100;

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function empty() { return { version: VERSION, tasks: [], goals: [], focus: null }; }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  function text(v, max) { return typeof v === "string" ? v.trim().slice(0, max) : ""; }
  function minutes(v) {
    var n = Math.round(Number(v));
    return v !== "" && v !== null && n >= 1 ? Math.min(n, MAX_MINUTES) : null;
  }
  function color(v) { return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : "#dcff3e"; }

  /* Accepts stored or imported data. Throws if it is not ours, drops broken entries. */
  function normalise(raw) {
    if (!raw || typeof raw !== "object" || raw.version !== VERSION || !Array.isArray(raw.tasks) || !Array.isArray(raw.goals)) {
      throw new Error("not a valid backup");
    }
    var s = empty(), seen = {};
    function id(v) {
      var ok = typeof v === "string" && /^[a-z0-9]{1,40}$/i.test(v) && !Object.prototype.hasOwnProperty.call(seen, v);
      var out = ok ? v : newId();
      seen[out] = true;
      return out;
    }
    raw.goals.forEach(function (g) {
      var name = g && text(g.name, 80);
      if (name) { s.goals.push({ id: id(g.id), name: name, color: color(g.color) }); }
    });
    raw.tasks.forEach(function (t) {
      var title = t && text(t.title, 300);
      if (!title) { return; }
      s.tasks.push({
        id: id(t.id), title: title, list: t.list === "later" ? "later" : "today",
        minutes: minutes(t.minutes), note: typeof t.note === "string" ? t.note.slice(0, 5000) : "",
        goalId: s.goals.some(function (g) { return g.id === t.goalId; }) ? t.goalId : null,
        steps: (Array.isArray(t.steps) ? t.steps : []).slice(0, MAX_STEPS).filter(function (x) { return x && text(x.title, 300); }).map(function (x) {
          return { id: id(x.id), title: text(x.title, 300), done: x.done === true };
        }),
        done: t.done === true, spentMs: t.spentMs > 0 && isFinite(t.spentMs) ? Number(t.spentMs) : 0
      });
    });
    var f = raw.focus, ft = f && find(s, f.taskId);
    if (ft && !ft.done && ft.list === "today") {
      s.focus = { taskId: ft.id, startedAt: f.startedAt > 0 && isFinite(f.startedAt) ? Number(f.startedAt) : null };
    }
    return s;
  }

  function find(s, id) { return s.tasks.find(function (t) { return t.id === id; }) || null; }
  function goal(s, id) { return s.goals.find(function (g) { return g.id === id; }) || null; }
  function open(s, list) { return s.tasks.filter(function (t) { return t.list === list && !t.done; }); }
  function done(s) { return s.tasks.filter(function (t) { return t.done; }); }

  function addTask(s, title, list) {
    title = text(title, 300);
    if (!title) { return null; }
    var t = { id: newId(), title: title, list: list === "later" ? "later" : "today", minutes: null, note: "", goalId: null, steps: [], done: false, spentMs: 0 };
    s.tasks.push(t);
    return t;
  }
  /* Reads tasks from a link such as #add?task=Water%20plants&minutes=10. Nothing is added here: the person decides.
     Invisible and direction-changing characters are removed, so what is shown is what gets added. */
  var MAX_OFFER = 20;
  function readLink(hash) {
    var out = { tasks: [], start: false, more: false }, t = null;
    function clean(v, max) { return text(v.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, " "), max); }
    function line(v) { return clean(v.replace(/\s+/g, " "), 300); }
    if (hash.slice(0, 5) !== "#add?") { return out; }
    new URLSearchParams(hash.slice(5)).forEach(function (v, k) {
      if (k === "start") { out.start = v === "1"; return; }
      if (k === "task") {
        t = line(v) ? { title: line(v), list: "today", minutes: null, note: "", steps: [] } : null;
        if (t && out.tasks.length < MAX_OFFER) { out.tasks.push(t); } else if (t) { out.more = true; }
        return;
      }
      if (!t) { return; }
      if (k === "minutes") { t.minutes = minutes(v); }
      if (k === "note") { t.note = clean(v, 1000); }
      if (k === "list") { t.list = v === "later" ? "later" : "today"; }
      if (k === "step" && line(v)) { if (t.steps.length < MAX_OFFER) { t.steps.push(line(v)); } else { out.more = true; } }
    });
    out.start = out.start && out.tasks.some(function (x) { return x.list === "today"; });
    return out;
  }
  /* Adds what the link offered. With start, the timer moves to the first new task for today. */
  function addOffer(s, offer, start, now) {
    var firstNew = null;
    offer.tasks.forEach(function (x) {
      var t = addTask(s, x.title, x.list);
      editTask(s, t.id, { minutes: x.minutes, note: x.note });
      x.steps.forEach(function (title) { addStep(s, t.id, title, null); });
      if (!firstNew && t.list === "today") { firstNew = t; }
    });
    if (start && firstNew) { pause(s, now); s.focus = { taskId: firstNew.id, startedAt: now }; }
  }
  function editTask(s, id, change) {
    var t = find(s, id);
    if (!t) { return; }
    if ("title" in change && text(change.title, 300)) { t.title = text(change.title, 300); }
    if ("minutes" in change) { t.minutes = minutes(change.minutes); }
    if ("note" in change) { t.note = String(change.note).slice(0, 5000); }
    if ("goalId" in change) { t.goalId = goal(s, change.goalId) ? change.goalId : null; }
  }
  function removeTask(s, id, now) {
    if (s.focus && s.focus.taskId === id) { dropFocus(s, now); }
    s.tasks = s.tasks.filter(function (t) { return t.id !== id; });
  }
  /* Puts a task before another one, or last in the list when beforeId is null. */
  function place(s, id, list, beforeId, now) {
    var t = find(s, id);
    if (!t || id === beforeId) { return; }
    if (list === "later" && s.focus && s.focus.taskId === id) { dropFocus(s, now); }
    s.tasks.splice(s.tasks.indexOf(t), 1);
    t.list = list;
    var at = beforeId ? s.tasks.findIndex(function (x) { return x.id === beforeId; }) : -1;
    s.tasks.splice(at < 0 ? s.tasks.length : at, 0, t);
  }
  function move(s, id, step) {
    var t = find(s, id), row = t ? open(s, t.list) : [], i = row.indexOf(t), j = i + step;
    if (i < 0 || j < 0 || j >= row.length) { return false; }
    var next = step > 0 ? row[j + 1] : row[j];
    place(s, id, t.list, next ? next.id : null);
    return true;
  }
  function goalsFirst(s, list) {
    var row = open(s, list), sorted = row.filter(function (t) { return t.goalId; }).concat(row.filter(function (t) { return !t.goalId; }));
    var changed = sorted.some(function (t, i) { return t !== row[i]; }), i = 0;
    s.tasks = s.tasks.map(function (t) { return t.list === list && !t.done ? sorted[i++] : t; });
    return changed;
  }
  function goalsAreFirst(s, list) { return !goalsFirst({ tasks: s.tasks.slice() }, list); }
  function setDone(s, id, value, now) {
    var t = find(s, id);
    if (!t) { return; }
    if (value && s.focus && s.focus.taskId === id) {
      var next = after(s, id);
      dropFocus(s, now);
      if (next) { s.focus = { taskId: next.id, startedAt: null }; }
    }
    t.done = value;
  }
  function clearDone(s) { s.tasks = s.tasks.filter(function (t) { return !t.done; }); }

  function addGoal(s, name, c) {
    name = text(name, 80);
    if (!name) { return null; }
    var g = { id: newId(), name: name, color: color(c) };
    s.goals.push(g);
    return g;
  }
  function editGoal(s, id, change) {
    var g = goal(s, id);
    if (!g) { return; }
    if ("name" in change && text(change.name, 80)) { g.name = text(change.name, 80); }
    if ("color" in change) { g.color = color(change.color); }
  }
  function removeGoal(s, id) {
    s.goals = s.goals.filter(function (g) { return g.id !== id; });
    s.tasks.forEach(function (t) { if (t.goalId === id) { t.goalId = null; } });
  }

  /* Steps: a flat list inside a task. The current step is the first one not ticked. */
  function step(t, id) { return t.steps.find(function (x) { return x.id === id; }) || null; }
  function currentStep(t) { return t.steps.find(function (x) { return !x.done; }) || null; }
  /* Adds before the given step, or last when beforeId is null or gone. */
  function addStep(s, taskId, title, beforeId) {
    var t = find(s, taskId);
    title = text(title, 300);
    if (!t || !title || t.steps.length >= MAX_STEPS) { return null; }
    var x = { id: newId(), title: title, done: false }, at = beforeId ? t.steps.indexOf(step(t, beforeId)) : -1;
    t.steps.splice(at < 0 ? t.steps.length : at, 0, x);
    return x;
  }
  function editStep(s, taskId, id, change) {
    var t = find(s, taskId), x = t && step(t, id);
    if (!x) { return; }
    if ("title" in change && text(change.title, 300)) { x.title = text(change.title, 300); }
    if ("done" in change) { x.done = change.done === true; }
  }
  function removeStep(s, taskId, id) {
    var t = find(s, taskId);
    if (t) { t.steps = t.steps.filter(function (x) { return x.id !== id; }); }
  }
  function moveStep(s, taskId, id, by) {
    var t = find(s, taskId), i = t ? t.steps.indexOf(step(t, id)) : -1, j = i + by;
    if (i < 0 || j < 0 || j >= t.steps.length) { return false; }
    t.steps.splice(j, 0, t.steps.splice(i, 1)[0]);
    return true;
  }

  /* Focus: one task, with a timer that can run or rest. */
  function after(s, id) {
    var row = open(s, "today"), i = row.findIndex(function (t) { return t.id === id; });
    return row.length > 1 ? row[(i + 1) % row.length] : null;
  }
  function spent(s, id, now) {
    var t = find(s, id);
    if (!t) { return 0; }
    var f = s.focus, running = f && f.taskId === id && f.startedAt;
    return t.spentMs + (running ? Math.max(0, now - f.startedAt) : 0);
  }
  function pause(s, now) {
    if (!s.focus || !s.focus.startedAt) { return; }
    var t = find(s, s.focus.taskId);
    if (t) { t.spentMs = spent(s, t.id, now); }
    s.focus.startedAt = null;
  }
  function dropFocus(s, now) { pause(s, now); s.focus = null; }
  function openFocus(s) {
    if (s.focus && find(s, s.focus.taskId)) { return true; }
    var first = open(s, "today")[0];
    s.focus = first ? { taskId: first.id, startedAt: null } : null;
    return !!first;
  }
  function start(s, now) { if (s.focus && !s.focus.startedAt) { s.focus.startedAt = now; } }
  function skip(s, now) {
    if (!s.focus) { return false; }
    var next = after(s, s.focus.taskId), running = !!s.focus.startedAt;
    if (!next) { return false; }
    pause(s, now);
    s.focus = { taskId: next.id, startedAt: running ? now : null };
    return true;
  }
  /* After sleep or a closed page, only count time up to the last sign of life. */
  function recover(s, lastTick, now) {
    if (!s.focus || !s.focus.startedAt) { return false; }
    var alive = Math.max(s.focus.startedAt, Math.min(lastTick || 0, now));
    if (now - alive <= GAP_MS) { return false; }
    pause(s, alive);
    return true;
  }

  function totals(s, now) {
    var ms = 0, untimed = 0;
    open(s, "today").forEach(function (t) {
      if (t.minutes) { ms += Math.max(0, t.minutes * 60000 - spent(s, t.id, now)); } else { untimed++; }
    });
    return { minutes: Math.ceil(ms / 60000), untimed: untimed, end: now + ms };
  }
  function duration(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h ? h + " h" : "") + (h && m ? " " : "") + (m || !h ? m + " min" : "");
  }
  function clock(ms) {
    var sec = Math.floor(Math.max(0, ms) / 1000), h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
    function two(n) { return String(n).padStart(2, "0"); }
    return (h ? h + ":" + two(m) : String(m)) + ":" + two(sec % 60);
  }

  var api = { empty: empty, clone: clone, normalise: normalise, find: find, goal: goal, open: open, done: done, addTask: addTask, readLink: readLink, addOffer: addOffer, editTask: editTask, removeTask: removeTask, place: place, move: move, goalsFirst: goalsFirst, goalsAreFirst: goalsAreFirst, setDone: setDone, clearDone: clearDone, currentStep: currentStep, addStep: addStep, editStep: editStep, removeStep: removeStep, moveStep: moveStep, addGoal: addGoal, editGoal: editGoal, removeGoal: removeGoal, spent: spent, pause: pause, openFocus: openFocus, start: start, skip: skip, recover: recover, totals: totals, duration: duration, clock: clock };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; } else { root.Logic = api; }
})(this);
