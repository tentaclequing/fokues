/* The look: dark, light or calm. Loaded in the page head so the right one shows from the start.
   Calm sits on top of dark or light, whichever was used last. Its styles are in calm.css. */
(function () {
  "use strict";
  var root = document.documentElement, THEME = "focuspocus.theme", CALM = "focuspocus.calm", theme = "dark", calm = false, chosen = false;
  function read() {
    try {
      var t = localStorage.getItem(THEME), c = localStorage.getItem(CALM);
      if (t === "dark" || t === "light") { theme = t; chosen = true; }
      if (c === "yes" || c === "no") { calm = c === "yes"; chosen = true; }
    } catch (e) { /* storage is off: the choice lasts until the page closes */ }
  }
  function mode() { return calm ? "calm" : theme; }
  function apply() {
    root.setAttribute("data-theme", theme);
    root.toggleAttribute("data-calm", calm);
    document.querySelectorAll("input[name=look]").forEach(function (r) { r.checked = r.value === mode(); });
  }
  function set(m) {
    calm = m === "calm";
    if (!calm) { theme = m === "light" ? "light" : "dark"; }
    chosen = true;
    try { localStorage.setItem(THEME, theme); localStorage.setItem(CALM, calm ? "yes" : "no"); } catch (e) { /* see above */ }
    apply();
  }
  read();
  apply();
  window.Look = { mode: mode, set: set, chosen: function () { return chosen; } };
  addEventListener("storage", function (e) { if (e.key === THEME || e.key === CALM) { read(); apply(); } });
  document.addEventListener("change", function (e) { if (e.target.name === "look") { set(e.target.value); } });
  document.addEventListener("DOMContentLoaded", function () {
    apply();
    /* Escape hides the tooltip until the pointer or focus comes back. */
    var b = document.querySelector(".theme");
    if (!b) { return; } /* the privacy page has no such button */
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { b.classList.add("notip"); } });
    ["mouseleave", "blur"].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove("notip"); }); });
  });
})();
