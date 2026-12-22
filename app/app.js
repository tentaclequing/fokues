(function () {
  "use strict";
  /* The storage names keep the app's first name on purpose: changing them would hide the saved tasks. */
  var L = window.Logic, KEY = "focuspocus.data", TICK = "focuspocus.tick";
  var state, openId = null, floatWin = null, undoState = null, dragId = null, lastBeat = 0, watch = null, stage = null;
  var stuck = null, stepDraft = {};
  var SHOWTIME = "focuspocus.showtime", showTime = false;
  /* On the very first visit the app opens with the choice of look. */
  var first = !window.Look.chosen() && location.hash === "";
  if (first) { history.replaceState(null, "", "#hello"); }
  try { showTime = localStorage.getItem(SHOWTIME) === "yes"; } catch (e) { /* starts hidden */ }
  var $ = function (id) { return document.getElementById(id); };

  /* Builds an element. Text always goes in as text, never as HTML. */
  function h(tag, props) {
    var e = document.createElement(tag), kids = [].slice.call(arguments, 2);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (k.slice(0, 2) === "on") { e.addEventListener(k.slice(2), v); }
      else if (k === "class") { e.className = v; }
      else if (k in e && k !== "list") { e[k] = v; }
      else if (v !== null && v !== false) { e.setAttribute(k, v); }
    });
    kids.forEach(function (c) { if (c) { e.append(c); } });
    return e;
  }
  function swatch(c) { var s = h("span", { class: "swatch", "aria-hidden": "true" }); s.style.backgroundColor = c; return s; }

  /* Storage */
  function load() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
      state = raw ? L.normalise(JSON.parse(raw)) : L.empty();
    } catch (e) {
      state = L.empty();
      if (raw) {
        try { localStorage.setItem(KEY + ".damaged", raw); } catch (e2) { /* nothing more to do */ }
        say("Your saved tasks could not be read. A copy was kept in this browser.");
      } else { say("This browser does not allow saving. Tasks will be lost when you close the page."); }
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { say("Could not save. The browser's storage is full or switched off."); return false; }
  }
  function beat(now) { lastBeat = now; try { localStorage.setItem(TICK, String(now)); } catch (e) { /* save() reports this */ } }
  function lastTick() { try { return Math.max(lastBeat, Number(localStorage.getItem(TICK)) || 0); } catch (e) { return lastBeat; } }

  function say(message, canUndo) {
    var box = $("status");
    box.replaceChildren(h("span", { textContent: message }));
    if (canUndo) {
      box.append(h("button", { type: "button", textContent: "Undo", onclick: function () {
        state = undoState; undoState = null; save(); hush(); render(); headingFocus();
      } }));
    }
    box.append(h("button", { type: "button", textContent: "Close", onclick: function () { hush(); headingFocus(); } }));
  }
  function hush() { $("status").replaceChildren(); }
  /* Runs a change, saves and redraws. With a message, the change can be undone. */
  function act(change, message) {
    var before = message ? L.clone(state) : null;
    hush();
    change();
    if (save() && message) { undoState = before; say(message, true); }
    render();
  }

  /* Tasks */
  function metaParts(t) {
    var g = L.goal(state, t.goalId), out = [];
    if (state.focus && state.focus.taskId === t.id && (floatWin || state.focus.startedAt)) { out.push(h("span", { class: "infocus", textContent: "In focus" })); }
    if (g) { out.push(h("span", { class: "goal" }, swatch(g.color), h("span", { textContent: g.name }))); }
    if (t.minutes) { out.push(h("span", { textContent: L.duration(t.minutes) })); }
    if (t.steps.length) { out.push(h("span", { textContent: t.steps.filter(function (x) { return x.done; }).length + " of " + t.steps.length + (t.steps.length === 1 ? " step" : " steps") })); }
    return out;
  }
  function taskRow(t) {
    var isOpen = openId === t.id, title = h("span", { class: "title", textContent: t.title }), meta = h("span", { class: "meta" });
    meta.append.apply(meta, metaParts(t));
    var tick = h("button", { type: "button", class: "tick" + (t.done ? " on" : ""), "data-f": "tick-" + t.id, textContent: t.done ? "\u2713" : "", "aria-label": (t.done ? "Not done: " : "Done: ") + t.title, onclick: function () {
      if (t.done) { act(function () { L.setDone(state, t.id, false, Date.now()); }); headingFocus(); }
      else { if (openId === t.id) { openId = null; } act(function () { L.setDone(state, t.id, true, Date.now()); }, "Done: " + t.title); headingFocus(); }
    } });
    var li = h("li", { class: "task" + (t.done ? " isdone" : "") });
    if (t.done) { li.append(h("div", { class: "line" }, tick, h("div", { class: "open-task" }, title, meta))); return li; }
    var opener = h("button", { type: "button", class: "open-task", "data-f": "open-" + t.id, "aria-expanded": String(isOpen), onclick: function () { openId = isOpen ? null : t.id; render(); } }, title, meta);
    li.append(h("div", { class: "line" }, tick, opener));
    if (isOpen) {
      li.append(editor(t, function () { title.textContent = t.title; tick.setAttribute("aria-label", "Done: " + t.title); meta.replaceChildren.apply(meta, metaParts(t)); drawTotals(); drawGoalsFirst(); }));
    } else { dragging(li, t); }
    return li;
  }
  /* Edits save while typing and update the row in place. Saving on leaving the field would shift
     the page between press and release, and the next click would miss. */
  function editor(t, refresh) {
    var id = t.id;
    function edit(change) { L.editTask(state, id, change); save(); refresh(); }
    var titleIn = h("input", { type: "text", id: "t-" + id, value: t.title, maxLength: 300, oninput: function () { edit({ title: titleIn.value }); }, onchange: function () { titleIn.value = t.title; } });
    var minIn = h("input", { type: "number", id: "m-" + id, min: "1", max: "1440", inputMode: "numeric", value: t.minutes || "", oninput: function () { edit({ minutes: minIn.value }); }, onchange: function () { minIn.value = t.minutes || ""; } });
    var noteIn = h("textarea", { id: "n-" + id, maxLength: 5000, value: t.note, oninput: function () { edit({ note: noteIn.value }); } });
    var chips = h("div", { class: "chips", role: "group", "aria-label": "Goal" });
    state.goals.forEach(function (g) {
      chips.append(h("button", { type: "button", class: "chip", "aria-pressed": String(t.goalId === g.id), onclick: function (e) {
        var on = t.goalId !== g.id;
        edit({ goalId: on ? g.id : null });
        chips.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        e.currentTarget.setAttribute("aria-pressed", String(on));
      } }, swatch(g.color), g.name));
    });
    function btn(label, key, run) { return h("button", { type: "button", class: "btn", "data-f": key + "-" + id, textContent: label, onclick: run }); }
    var other = t.list === "today" ? "later" : "today";
    return h("div", { class: "edit" },
      h("div", { class: "field" }, h("label", { htmlFor: "t-" + id, textContent: "Task" }), titleIn),
      stepsEditor(t, refresh),
      state.goals.length ? h("div", { class: "field" }, h("strong", { textContent: "Goal" }), chips) : null,
      h("div", { class: "field" }, h("label", { htmlFor: "m-" + id, textContent: "Minutes" }), minIn),
      h("div", { class: "field" }, h("label", { htmlFor: "n-" + id, textContent: "Note" }), noteIn),
      h("div", { class: "row" },
        btn("Move up", "up", function () { act(function () { L.move(state, id, -1); }); }),
        btn("Move down", "down", function () { act(function () { L.move(state, id, 1); }); }),
        btn(other === "later" ? "Move to Later" : "Move to Today", "list", function () {
          openId = null;
          act(function () { L.place(state, id, other, null, Date.now()); }, "Moved to " + (other === "later" ? "Later" : "Today") + ": " + t.title);
          headingFocus();
        }),
        btn("Delete", "del", function () { openId = null; act(function () { L.removeTask(state, id, Date.now()); }, "Deleted: " + t.title); headingFocus(); })));
  }
  /* "I'm stuck": one question at a time, each answer becomes a step. Only on demand, and nothing leaves this device.
     Answers go in front of the steps that are still open, because those are where the user got stuck. */
  var QUESTIONS = ["What do you need to open or pick up first?", "What comes after that?", "Is anything missing or in the way?"];
  function focusOn(key, inFloat) { var e = [].find.call((inFloat && floatWin ? floatWin.document : document).querySelectorAll("[data-f]"), function (x) { return x.getAttribute("data-f") === key; }); if (e) { e.focus(); } }
  function openStuck(t, inFloat) {
    var next = L.currentStep(t);
    stuck = { taskId: t.id, q: 0, before: next ? next.id : null, draft: "", mood: "hello", inFloat: !!inFloat };
    hush(); render(); focusOn("answer", stuck.inFloat);
  }
  function closeStuck() { var inFloat = stuck.inFloat; stuck = null; render(); focusOn("stuck", inFloat); }
  function nextQuestion() {
    if (stuck.q >= QUESTIONS.length - 1) { closeStuck(); return; }
    stuck.q += 1; stuck.draft = ""; render(); focusOn("answer", stuck.inFloat);
  }
  function isStuck(t, inFloat) { return !!stuck && stuck.taskId === t.id && stuck.inFloat === !!inFloat; }
  var STUCK_TIP = "Let foküs walk you through each sub step you need to accomplish your task";
  /* Escape hides the tooltip until the pointer or focus comes back. */
  function stuckButton(t, inFloat) {
    var b = h("button", { type: "button", class: "btn stuck", "data-f": "stuck", "aria-label": "I'm stuck", "aria-description": STUCK_TIP, "data-tip": STUCK_TIP, onclick: function () { openStuck(t, inFloat); }, onkeydown: function (e) { if (e.key === "Escape") { b.classList.add("notip"); } } }, window.Face(), h("span", { textContent: "I'm stuck" }));
    ["mouseleave", "blur"].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove("notip"); }); });
    return b;
  }
  function stuckPanel(t) {
    var last = stuck.q === QUESTIONS.length - 1, face = window.Face(stuck.mood);
    stuck.mood = "";
    var input = h("input", { type: "text", id: "answer", "data-f": "answer", maxLength: 300, autocomplete: "off", value: stuck.draft, oninput: function () { stuck.draft = input.value; } });
    return h("form", { class: "ask", onkeydown: function (e) { if (e.key === "Escape") { e.preventDefault(); closeStuck(); } }, onsubmit: function (e) {
      e.preventDefault();
      var answer = input.value;
      if (!answer.trim()) { nextQuestion(); return; }
      var first = L.currentStep(t), before = last ? first && first.id : stuck.before;
      stuck.draft = "";
      stuck.mood = "happy";
      if (stuck.q === 0) { stuck.q = 1; }
      act(function () { L.addStep(state, t.id, answer, before); });
      if (last) { closeStuck(); } else { focusOn("answer", stuck.inFloat); }
    } },
      h("div", { class: "question" }, face, h("label", { htmlFor: "answer", textContent: QUESTIONS[stuck.q] })), input,
      last ? h("p", { class: "note", textContent: "Your answer goes to the top, so you deal with it first." }) : null,
      h("div", { class: "row" },
        h("button", { class: "btn main", "data-f": "answer-add", textContent: "Add step" }),
        last ? null : h("button", { type: "button", class: "btn", "data-f": "answer-next", textContent: "Next question", onclick: nextQuestion }),
        h("button", { type: "button", class: "btn", "data-f": "answer-close", textContent: "Close", onclick: closeStuck })));
  }
  function stepTick(t, x) {
    return h("button", { type: "button", class: "tick" + (x.done ? " on" : ""), "data-f": "step-" + x.id, textContent: x.done ? "\u2713" : "", "aria-label": (x.done ? "Step not done: " : "Step done: ") + x.title, onclick: function () {
      act(function () { L.editStep(state, t.id, x.id, { done: !x.done }); });
    } });
  }
  /* The full list with editing, in an opened task. */
  function stepsEditor(t, refresh) {
    var list = h("ul", { class: "steps-list", "aria-label": "Steps" });
    t.steps.forEach(function (x, i) {
      var name = h("input", { type: "text", "data-f": "stepname-" + x.id, value: x.title, maxLength: 300, "aria-label": "Step " + (i + 1), oninput: function () { L.editStep(state, t.id, x.id, { title: name.value }); save(); refresh(); }, onchange: function () { name.value = x.title; } });
      function small(sign, key, label, run) { return h("button", { type: "button", class: "btn sign", "data-f": key + "-" + x.id, textContent: sign, "aria-label": label + ": " + x.title, onclick: run }); }
      list.append(h("li", { class: "step" + (x.done ? " isdone" : "") }, stepTick(t, x), name, h("span", { class: "signs" },
        small("\u2191", "stepup", "Move step up", function () { act(function () { L.moveStep(state, t.id, x.id, -1); }); }),
        small("\u2193", "stepdown", "Move step down", function () { act(function () { L.moveStep(state, t.id, x.id, 1); }); }),
        small("\u00d7", "stepdel", "Delete step", function () { act(function () { L.removeStep(state, t.id, x.id); }, "Deleted step: " + x.title); focusOn("newstep-" + t.id); }))));
    });
    var add = h("input", { type: "text", id: "s-" + t.id, "data-f": "newstep-" + t.id, maxLength: 300, autocomplete: "off", placeholder: "Add a step", value: stepDraft[t.id] || "", oninput: function () { stepDraft[t.id] = add.value; } });
    var form = h("form", { class: "add", onsubmit: function (e) {
      e.preventDefault();
      var v = add.value;
      delete stepDraft[t.id];
      if (v.trim()) { act(function () { L.addStep(state, t.id, v, null); }); }
      focusOn("newstep-" + t.id);
    } }, h("label", { class: "offscreen", htmlFor: "s-" + t.id, textContent: "New step" }), add, h("button", { class: "btn", textContent: "Add" }));
    return h("div", { class: "field steps-field" }, h("strong", { textContent: "Steps" }), t.steps.length ? list : null, form, isStuck(t) ? stuckPanel(t) : stuckButton(t));
  }
  /* Focus shows only the step to do now. While answering questions it shows the steps so far. */
  function stepsInFocus(t) {
    var now = L.currentStep(t), n = t.steps.length;
    if (isStuck(t)) {
      var sofar = h("ol", { class: "sofar", "aria-label": "Steps so far" });
      t.steps.forEach(function (x) { if (!x.done) { sofar.append(h("li", { textContent: x.title })); } });
      return h("div", { class: "asking-box" }, stuckPanel(t), now ? sofar : null);
    }
    if (!n) { return null; }
    if (!now) { return h("p", { class: "note", textContent: n === 1 ? "The step is done." : "All " + n + " steps are done." }); }
    return h("div", { class: "now" }, h("p", { class: "note", textContent: "Step " + (t.steps.indexOf(now) + 1) + " of " + n }),
      h("button", { type: "button", class: "nowstep", "data-f": "nowstep", "aria-label": "Step done: " + now.title, onclick: function () {
        act(function () { L.editStep(state, t.id, now.id, { done: true }); }, "Step done: " + now.title);
      } }, h("span", { class: "square", "aria-hidden": "true" }), h("span", { textContent: now.title })));
  }
  function dragging(li, t) {
    li.draggable = true;
    li.addEventListener("dragstart", function (e) { dragId = t.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.title); });
    li.addEventListener("dragend", function () { dragId = null; li.classList.remove("over"); });
    li.addEventListener("dragover", function (e) { if (dragId && dragId !== t.id) { e.preventDefault(); li.classList.add("over"); } });
    li.addEventListener("dragleave", function () { li.classList.remove("over"); });
    li.addEventListener("drop", function (e) {
      if (!dragId) { return; }
      e.preventDefault();
      var moved = dragId; dragId = null;
      act(function () { L.place(state, moved, t.list, t.id, Date.now()); });
    });
  }
  function drawTotals() {
    var now = Date.now(), sum = L.totals(state, now), n = L.open(state, "today").length, parts = [];
    if (sum.minutes) { parts.push(L.duration(sum.minutes) + ", done by " + new Date(sum.end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })); }
    if (sum.minutes && sum.untimed) { parts.push(sum.untimed + " without a time"); }
    $("totals").textContent = parts.join(" + ");
        $("go-focus").hidden = !n;
    $("go-focus").textContent = floatWin ? "Show focus window" : state.focus && state.focus.startedAt ? "Back to focus" : "Focus";
  }
  function drawGoalsFirst() { $("goals-first").hidden = L.goalsAreFirst(state, "today"); }
  function drawTasks() {
    ["today", "later"].forEach(function (list) { $("list-" + list).replaceChildren.apply($("list-" + list), L.open(state, list).map(taskRow)); });
    var done = L.done(state);
    $("list-done").replaceChildren.apply($("list-done"), done.map(taskRow));
    $("empty-today").hidden = L.open(state, "today").length > 0;
    $("count-later").textContent = L.open(state, "later").length || "";
    $("count-done").textContent = done.length || "";
    $("done").hidden = !done.length;
    drawTotals();
    drawGoalsFirst();
  }

  /* Goals */
  function goalRow(g) {
    var name = h("input", { type: "text", value: g.name, maxLength: 80, "aria-label": "Name of goal " + g.name, onchange: function () { L.editGoal(state, g.id, { name: name.value }); name.value = g.name; name.setAttribute("aria-label", "Name of goal " + g.name); col.setAttribute("aria-label", "Colour of " + g.name); del.setAttribute("aria-label", "Remove goal " + g.name); save(); } });
    var col = h("input", { type: "color", value: g.color, "aria-label": "Colour of " + g.name, onchange: function () { L.editGoal(state, g.id, { color: col.value }); save(); } });
    var del = h("button", { type: "button", class: "btn", textContent: "Remove", "aria-label": "Remove goal " + g.name, onclick: function () { act(function () { L.removeGoal(state, g.id); }, "Removed goal: " + g.name + ". Its tasks are still here."); headingFocus(); } });
    return h("li", { class: "task goalrow" }, col, name, del);
  }

  /* Focus: the sand watch on the page and the one in the focus window show the same timer */
  function timeParts(now) {
    var t = L.find(state, state.focus.taskId), used = L.spent(state, t.id, now), total = (t.minutes || 0) * 60000;
    var p = { t: t, used: used, running: !!state.focus.startedAt, over: !!total && used >= total, left: total ? Math.max(0, 1 - used / total) : 1, extra: total ? Math.max(0, used / total - 1) : 0 };
    p.clock = L.clock(!total ? used : p.over ? used - total : Math.ceil((total - used) / 1000) * 1000);
    p.label = !total ? "so far" : (p.over ? "over " : "left of ") + L.duration(t.minutes);
    /* Calm: whole minutes only, so nothing ticks. Without minutes there is no end, and the watch rests half full. */
    p.short = (p.over ? "+" : "") + p.clock;
    if (window.Look.mode() === "calm") {
      var min = Math.floor((p.over ? used - total : used) / 60000);
      p.clock = !total ? L.duration(min) : !p.over ? L.duration(Math.ceil((total - used) / 60000)) : min ? L.duration(min) : "Time's up";
      if (p.over && !min) { p.label = "after " + L.duration(t.minutes); }
      p.short = p.clock + (!total || (p.over && !min) ? "" : p.over ? " over" : " left");
      if (!total) { p.left = 0.5; }
    }
    p.about = L.duration(!total ? Math.floor(used / 60000) : p.over ? Math.floor((used - total) / 60000) : Math.ceil((total - used) / 60000)) + " " + p.label;
    return p;
  }
  function toggleRun() {
    act(function () { var now = Date.now(); if (state.focus.startedAt) { L.pause(state, now); } else { beat(now); L.start(state, now); } });
  }
  function mainControls(p, inFloat) {
    return h("div", { class: "row controls" },
      h("button", { type: "button", class: "btn main", "data-f": "run", textContent: p.running ? "Pause" : "Start", onclick: toggleRun }),
      h("button", { type: "button", class: "btn", "data-f": "done", textContent: "Done", onclick: function () {
        act(function () { L.setDone(state, p.t.id, true, Date.now()); }, "Done: " + p.t.title);
      } }),
      isStuck(p.t, inFloat) ? null : stuckButton(p.t, inFloat));
  }
  function skipButton() {
    return L.open(state, "today").length < 2 ? null : h("button", { type: "button", class: "btn quiet", "data-f": "skip", textContent: "Skip", onclick: function () { act(function () { L.skip(state, Date.now()); }); } });
  }
  /* "Show time" and the time share one spot: click either to get the other. */
  function timeSlot(label) {
    return h("button", { type: "button", class: showTime ? "time" : "btn quiet showtime", "data-f": "showtime", title: showTime ? "Hide time" : null, textContent: showTime ? "" : "Show time", onclick: function () {
      showTime = !showTime;
      try { localStorage.setItem(SHOWTIME, showTime ? "yes" : "no"); } catch (e) { /* lasts until the page closes */ }
      render();
    } }, showTime ? h("span", { "data-clock": "" }) : null, showTime && label ? h("small", { "data-label": "" }) : null, showTime ? h("span", { class: "offscreen", textContent: ", hide time" }) : null);
  }
  /* The watch is built once, so its movement carries on when the text under it is redrawn. */
  function makeStage() {
    var w = window.Watch(document, toggleRun, "watch"), info = h("div", { class: "stageinfo" });
    return { el: h("div", { class: "stage" }, w.el, info), watch: w, info: info };
  }
  /* The big page: for phones, and when the browser blocks the focus window. */
  function drawFocus() {
    var page = $("view-focus"), leave = h("a", { class: "btn quiet", href: "#tasks", "data-f": "leave", textContent: "See Task List" });
    if (!state.focus) {
      page.replaceChildren(h("div", { class: "focusbox" }, h("h1", { tabIndex: -1 }, h("span", { class: "hl", textContent: "All done" })), h("p", { class: "lead", textContent: "Nothing left in Today." }), leave));
      return;
    }
    stage = stage || makeStage();
    if (!page.contains(stage.el)) { page.replaceChildren(stage.el); }
    var p = timeParts(Date.now()), g = L.goal(state, p.t.goalId), kids = [
      timeSlot(true),
      h("h1", { tabIndex: -1, textContent: p.t.title }),
      g ? h("p", { class: "goal" }, swatch(g.color), h("span", { textContent: "Goal: " + g.name })) : null,
      stepsInFocus(p.t),
      p.t.note ? h("p", { class: "focusnote", textContent: p.t.note }) : null,
      mainControls(p),
      h("div", { class: "row" }, skipButton(), hasWindows() ? h("button", { type: "button", class: "btn quiet", "data-f": "float", textContent: floatWin ? "Close focus window" : "Open focus window", onclick: function () { if (floatWin) { floatWin.close(); } else { openFloat(); } } }) : null, leave)];
    stage.info.replaceChildren.apply(stage.info, kids.filter(Boolean));
    stage.el.classList.toggle("asking", isStuck(p.t));
    paintFocus(p);
  }
  var DROP_MS = 5 * 60000;
  function watchState(p) {
    return { left: p.left, extra: p.extra, running: p.running, started: p.used > 0, task: p.t.id, beat: window.Look.mode() === "calm" && !p.over ? Math.floor(p.used / DROP_MS) : null, name: (p.running ? "Pause" : "Start") + ": " + p.t.title + ", " + p.about };
  }
  function paintFocus(p) {
    if (!stage) { return; }
    var c = stage.info.querySelector("[data-clock]");
    stage.watch.update(watchState(p));
    if (c) { c.textContent = p.clock; stage.info.querySelector("[data-label]").textContent = p.label; }
  }
  /* The focus window. While the timer runs, its buttons show only on pointing at it or by keyboard. */
  function drawFloat() {
    if (!floatWin) { return; }
    if (!state.focus) { floatWin.close(); return; }
    var p = timeParts(Date.now()), d = floatWin.document, asking = isStuck(p.t, true), now = L.currentStep(p.t);
    keepFocus(d, function () {
      var what = now && !asking ? h("button", { type: "button", class: "what", "data-f": "nowstep", title: p.t.title, "aria-label": "Step done: " + now.title, onclick: function () {
        act(function () { L.editStep(state, p.t.id, now.id, { done: true }); }, "Step done: " + now.title);
      } }, h("span", { class: "square", "aria-hidden": "true" }), h("span", { class: "words", textContent: now.title })) : h("p", { class: "what", title: p.t.title }, h("span", { class: "words", textContent: p.t.title }));
      var kids = asking ? [what, stuckPanel(p.t)] : [timeSlot(false), what, mainControls(p, true)], skip = asking ? null : skipButton();
      if (skip) { skip.classList.remove("quiet"); kids[2].insertBefore(skip, kids[2].lastChild); }
      d.querySelector(".floatinfo").replaceChildren.apply(d.querySelector(".floatinfo"), kids);
    });
    d.body.classList.toggle("asking", asking);
    d.body.classList.toggle("busy", p.running && !asking);
    d.title = p.t.title;
    paintFloat(p);
  }
  function paintFloat(p) {
    if (!floatWin) { return; }
    var c = floatWin.document.querySelector("[data-clock]");
    watch.update(watchState(p));
    if (c) { c.textContent = p.short; }
  }
  /* The focus window follows dark, light and Calm, also when they change while it is open. */
  function copyLook(doc) {
    var from = document.documentElement;
    doc.documentElement.setAttribute("data-theme", from.getAttribute("data-theme"));
    doc.documentElement.toggleAttribute("data-calm", from.hasAttribute("data-calm"));
  }
  new MutationObserver(function () { if (floatWin) { copyLook(floatWin.document); } render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-calm"] });
  function hasWindows() { return matchMedia("(hover: hover)").matches; }
  /* Without internet the focus window cannot load files itself, so the page fetches them early and hands them over. */
  var STYLES = ["neon-blocks.css", "app.css", "calm.css"], outfit = null;
  async function fetchOutfit() {
    async function get(f, kind) { var r = await fetch(f); if (!r.ok) { throw new Error(f); } return r[kind](); }
    var css = await Promise.all(STYLES.map(function (f) { return get(f, "text"); }));
    var fonts = await Promise.all([["Regular", "400"], ["Medium", "500"], ["Bold", "700"]].map(async function (x) { return { weight: x[1], data: await get("fonts/SpaceGrotesk-" + x[0] + ".ttf", "arrayBuffer") }; }));
    outfit = { css: css.join("\n").replace(/@font-face\s*{[^}]*}/g, ""), fonts: fonts };
  }
  fetchOutfit().catch(function () { /* the window loads the files itself */ });
  function dress(w) {
    try {
      if (!outfit) { throw new Error("not loaded yet"); }
      var sheet = new w.CSSStyleSheet();
      sheet.replaceSync(outfit.css);
      w.document.adoptedStyleSheets = [sheet];
      outfit.fonts.forEach(function (f) { w.document.fonts.add(new w.FontFace("Space Grotesk", f.data, { weight: f.weight })); });
    } catch (e) {
      STYLES.forEach(function (f) { w.document.head.append(h("link", { rel: "stylesheet", href: new URL(f, location.href).href })); });
    }
  }
  /* Some systems keep this window on top by themselves, others only when the user says so (Alt+Space on Linux).
     Opening it again brings it back when it is hidden behind other windows. */
  async function openFloat() {
    var w = null, size = { width: 330, height: 430 };
    L.openFocus(state); save();
    if (!state.focus) { return; }
    if (floatWin) { floatWin.close(); floatWin = null; }
    try { if (window.documentPictureInPicture) { w = await window.documentPictureInPicture.requestWindow(size); } } catch (e) { w = null; }
    if (!w) { w = window.open("", "fokues-small", "popup,width=" + size.width + ",height=" + size.height); }
    if (!w) {
      location.hash = "focus"; render();
      say("The browser blocked the focus window, so here is the big one. Allow pop-ups for this page to use the small one.");
      return;
    }
    w.document.documentElement.lang = "en";
    copyLook(w.document);
    w.document.head.replaceChildren();
    dress(w);
    w.document.body.className = "float";
    watch = window.Watch(w.document, toggleRun);
    w.document.body.replaceChildren(watch.el, h("div", { class: "floatinfo" }));
    floatWin = w;
    ["pointerdown", "keydown"].forEach(function (n) { w.addEventListener(n, noticed, true); });
    /* Its own clock: browsers slow down timers of a tab in the background. */
    w.setInterval(tickTime, 1000);
    w.addEventListener("pagehide", function () { if (floatWin === w) { floatWin = null; if (stuck && stuck.inFloat) { stuck = null; } render(); } });
    render();
    hint();
  }
  /* Shown until the user closes it once with "Got it". */
  function hint() {
    var KEY_HINT = "focuspocus.tophint";
    if (!/Linux/.test(navigator.userAgent)) { return; } /* Windows and Mac keep the window on top by themselves */
    try { if (localStorage.getItem(KEY_HINT) === "seen") { return; } } catch (e) { return; }
    say("Focus window hidden behind others? Click it, press Alt+Space and choose \"Always on Top\".");
    var ok = $("status").lastChild;
    ok.textContent = "Got it";
    ok.addEventListener("click", function () { try { localStorage.setItem(KEY_HINT, "seen"); } catch (e) { /* shows again next time */ } });
  }
  /* Time is up: ring once, then again after 2 and 10 minutes unless the user has noticed.
     Only rings for a task this page has seen running with time left, so opening an old one stays quiet. */
  var REMIND_MS = [0, 2 * 60000, 10 * 60000], armed = null, waiting = null;
  function noticed() { if (waiting && waiting.stage > 0) { waiting = null; } }
  function timeUp(p) {
    if (!p.t.minutes || !p.over) { armed = p.t.minutes ? p.t.id : null; waiting = null; return; }
    if (armed === p.t.id) { waiting = { id: p.t.id, stage: 0 }; armed = null; }
    if (!waiting || waiting.id !== p.t.id) { waiting = null; return; }
    var late = p.used - p.t.minutes * 60000, due = waiting.stage;
    while (due < REMIND_MS.length && late >= REMIND_MS[due]) { due += 1; }
    if (due === waiting.stage) { return; }
    waiting = { id: p.t.id, stage: due };
    ring(p.t, due);
    if (due === REMIND_MS.length) { waiting = null; }
  }
  function ring(t, due) {
    /* With foküs open in two tabs, only the first one rings. */
    var mark = t.id + ":" + state.focus.startedAt + ":" + due;
    try { if (localStorage.getItem("focuspocus.rang") === mark) { return; } localStorage.setItem("focuspocus.rang", mark); } catch (e) { /* rings in both */ }
    var calm = window.Look.mode() === "calm";
    window.Chime.ring(t.title, window.Look.mode(), function () { noticed(); location.hash = "focus"; });
    $("announce").textContent = "";
    setTimeout(function () { $("announce").textContent = "Time's up: " + t.title; }, 50);
    if (!calm) { if (stage) { stage.watch.hop(); } if (floatWin) { watch.hop(); } }
  }
  ["pointerdown", "keydown"].forEach(function (n) { addEventListener(n, noticed, true); });
  function drawSettings() {
    $("set-sound").checked = window.Chime.soundOn();
    $("set-notify").checked = window.Chime.notifyOn();
    $("notify-row").hidden = !window.Chime.canNotify();
  }
  $("set-sound").addEventListener("change", function (e) { window.Chime.setSound(e.target.checked); });
  $("listen").addEventListener("click", async function () { if (!await window.Chime.play(window.Look.mode())) { say("Your browser did not play the sound."); } });
  $("set-notify").addEventListener("change", async function (e) {
    var on = e.target.checked, answer = on ? await Notification.requestPermission() : "";
    window.Chime.setNotify(on && answer === "granted");
    $("notify-text").textContent = on && answer !== "granted" ? "Your browser did not allow it. You can change that in its settings for this page." : "You see it in other programs too. Your browser will ask for permission.";
    drawSettings();
  });
  function tickTime() {
    var now = Date.now();
    if (state.focus && state.focus.startedAt) {
      if (L.recover(state, lastTick(), now)) { save(); render(); say("The timer was paused while the app was closed or asleep."); return; }
      if (now - lastBeat > 10000) { beat(now); }
      var p = timeParts(now);
      timeUp(p);
      paintFocus(p);
      paintFloat(p);
    }
    if (view() === "tasks") { drawTotals(); }
    title();
  }

  /* Pages */
  function view() { var v = location.hash.slice(1).split("?")[0]; if (v === "add") { return L.readLink(location.hash).tasks.length ? "add" : "tasks"; } return ["goals", "backup", "focus", "look", "hello"].indexOf(v) >= 0 ? v : "tasks"; }
  function title() {
    var v = view(), name = { tasks: "Tasks", goals: "Goals", backup: "Backup", focus: "Focus", look: "Look" }[v];
    var running = state.focus && state.focus.startedAt, p = running ? timeParts(Date.now()) : null;
    document.title = (p ? (showTime ? p.clock + " " : p.over ? "Time's up: " : "") + p.t.title : name) + " | " + window.APP_NAME;
  }
  function headingFocus() { var x = document.querySelector(view() === "hello" ? "#intro h1" : view() === "look" ? "#look-title" : "#view-" + view() + " h1"); if (x) { x.focus({ preventScroll: true }); } }
  function keepFocus(doc, draw) {
    var key = doc.activeElement && doc.activeElement.getAttribute("data-f");
    draw();
    if (key) {
      var e = [].find.call(doc.querySelectorAll("[data-f]"), function (x) { return x.getAttribute("data-f") === key; });
      if (e) { e.focus(); } else if (doc === document) { headingFocus(); }
    }
  }
  /* Tasks from a link, for example made by the person's own AI agent. Only a click adds them. */
  function drawOffer() {
    var o = L.readLink(location.hash), n = o.tasks.length;
    document.querySelector("#view-add h1 span").textContent = n === 1 ? "Add this?" : "Add these?";
    $("offer-text").textContent = (n === 1 ? "This link has a task for you." : "This link has " + n + " tasks for you.") + " Nothing is added until you say so." + (o.more ? " It had more in it than fits, so the rest is left out." : "");
    $("offer-list").replaceChildren.apply($("offer-list"), o.tasks.map(function (t) {
      var meta = [t.list === "later" ? "Later" : "Today"].concat(t.minutes ? [L.duration(t.minutes)] : []);
      return h("li", { class: "task offered" }, h("strong", { textContent: t.title }), h("span", { class: "note", textContent: meta.join(", ") }),
        t.steps.length ? h.apply(null, ["ol", {}].concat(t.steps.map(function (x) { return h("li", { textContent: x }); }))) : null,
        t.note ? h("p", { class: "offernote", textContent: t.note }) : null);
    }));
    $("offer-start").hidden = !o.start;
    $("offer-add").classList.toggle("main", !o.start);
  }
  /* The link leaves the address bar, so a reload does not offer the same tasks again. */
  function takeOffer(add, start) {
    var o = L.readLink(location.hash), n = o.tasks.length, now = Date.now();
    if (!n) { return; }
    history.replaceState(null, "", "#tasks");
    if (add) {
      if (start) { beat(now); }
      act(function () { L.addOffer(state, o, start, now); }, n === 1 ? "Added 1 task." : "Added " + n + " tasks.");
      if (!start && o.tasks.some(function (t) { return t.list === "later"; })) { $("later").open = true; }
    } else { hush(); }
    show();
    if (start) { $("go-focus").click(); }
  }
  /* The intro: the sand watch says hello above the choice of look. */
  /* New means: nothing was ever saved here. Only this browser is asked, and it tells nobody. */
  function isNew() {
    if (state.tasks.length) { return false; }
    try { return localStorage.getItem(KEY) === null; } catch (e) { return true; }
  }
  function drawHello() {
    var fresh = isNew();
    document.querySelector("#intro h1 span").textContent = fresh ? "Hi there!" : "Welcome back!";
    $("intro-lead").hidden = $("intro-start").hidden = !fresh;
    $("intro-done").textContent = fresh ? "Add my first task" : "Back to my tasks";
    if ($("hello-watch").firstChild) { return; }
    var w = window.Watch(document, function () {}, "hello");
    w.update({ left: .62, extra: 0, running: true, started: true, beat: null, task: null, name: "" });
    $("hello-watch").append(w.el);
  }
  function render() {
    var v = view();
    keepFocus(document, function () {
      ["tasks", "goals", "backup", "focus", "look", "add"].forEach(function (n) { $("view-" + n).hidden = n !== v && !(n === "look" && v === "hello"); });
      $("intro").hidden = v !== "hello"; $("agents").hidden = v !== "hello"; $("look-title").hidden = v === "hello";
      document.body.classList.toggle("hi", v === "hello");
      document.body.classList.toggle("focusing", v === "focus");
      document.body.classList.toggle("first", (v === "hello" || v === "look") && first);
      $("look-done").hidden = v === "hello"; $("intro-done").hidden = v !== "hello";
      document.querySelectorAll(".top nav a").forEach(function (a) { if (a.hash === "#" + v) { a.setAttribute("aria-current", "page"); } else { a.removeAttribute("aria-current"); } });
      if (v === "tasks") { drawTasks(); }
      if (v === "goals") { $("list-goals").replaceChildren.apply($("list-goals"), state.goals.map(goalRow)); }
      if (v === "focus") { drawFocus(); }
      if (v === "look" || v === "hello") { drawSettings(); }
      if (v === "hello") { drawHello(); }
      if (v === "add") { drawOffer(); }
    });
    drawFloat();
    title();
  }
  function show() {
    if (view() === "focus" && !state.focus) { L.openFocus(state); save(); }
    render();
    headingFocus();
    scrollTo(0, 0);
  }

  function onAdd(form, input, add) {
    $(form).addEventListener("submit", function (e) {
      e.preventDefault();
      if ($(input).value.trim()) { act(function () { add($(input).value); }); $(input).value = ""; }
      $(input).focus();
    });
  }
  onAdd("add-today", "new-today", function (v) { L.addTask(state, v, "today"); });
  onAdd("add-later", "new-later", function (v) { L.addTask(state, v, "later"); });
  onAdd("add-goal", "new-goal", function (v) { L.addGoal(state, v, $("new-color").value); });
  $("go-focus").addEventListener("click", function () { if (hasWindows()) { openFloat(); } else { location.hash = "focus"; } });
  $("goals-first").addEventListener("click", function () { act(function () { L.goalsFirst(state, "today"); }, "Goal tasks moved to the top."); headingFocus(); });
  $("clear-done").addEventListener("click", function () { act(function () { L.clearDone(state); }, "Cleared done tasks."); headingFocus(); });
  $("look-done").addEventListener("click", function () { window.Look.set(window.Look.mode()); first = false; location.hash = "tasks"; });
  $("intro-done").addEventListener("click", function () {
    var fresh = isNew();
    window.Look.set(window.Look.mode()); first = false;
    /* Changes the page straight away, because phones only open the keyboard during the tap itself. */
    history.pushState(null, "", "#tasks"); show();
    if (fresh) { $("new-today").focus({ preventScroll: true }); }
  });
  $("offer-add").addEventListener("click", function () { takeOffer(true, false); });
  $("offer-start").addEventListener("click", function () { takeOffer(true, true); });
  $("offer-no").addEventListener("click", function () { takeOffer(false, false); });
  $("export").addEventListener("click", function () {
    var copy = L.clone(state), d = new Date();
    copy.focus = null;
    copy.tasks.forEach(function (t) { t.spentMs = L.spent(state, t.id, d.getTime()); });
    var url = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" }));
    var day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    h("a", { href: url, download: window.APP_FILE + "-" + day + ".json" }).click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  });
  $("import").addEventListener("change", async function (e) {
    var file = e.target.files[0], next;
    e.target.value = "";
    if (!file) { return; }
    try { next = L.normalise(JSON.parse(await file.text())); next.focus = null; }
    catch (err) { say("That file is not a backup from this app. Nothing was changed."); return; }
    openId = null;
    act(function () { state = next; }, "Backup loaded: " + next.tasks.length + " tasks, " + next.goals.length + " goals.");
  });
  document.querySelector(".skip").addEventListener("click", function (e) { e.preventDefault(); $("main").focus(); });
  addEventListener("hashchange", show);
  addEventListener("storage", function (e) { if (e.key === KEY) { undoState = null; hush(); load(); render(); } });
  addEventListener("pagehide", function () { if (state.focus && state.focus.startedAt) { beat(Date.now()); } if (floatWin) { floatWin.close(); } });
  addEventListener("visibilitychange", tickTime);

  document.querySelectorAll("[data-app-name]").forEach(function (e) { e.textContent = window.APP_NAME; });
  load();
  if (L.recover(state, lastTick(), Date.now())) { save(); say("The timer was paused while the app was closed or asleep."); }
  if (view() === "focus" && !state.focus) { L.openFocus(state); save(); }
  render();
  try { var ticker = new Worker("ticker.js"); ticker.onmessage = tickTime; ticker.onerror = function () { setInterval(tickTime, 1000); }; }
  catch (e) { setInterval(tickTime, 1000); }
})();
