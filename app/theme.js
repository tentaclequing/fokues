/* Light and dark mode. Loaded in the page head so the right colours show from the start.
   Switching only changes one attribute on the page, so nothing the user typed is touched. */
(function () {
  "use strict";
  var root = document.documentElement, KEY = root.getAttribute("data-theme-key") || "theme";
  var system = window.matchMedia("(prefers-color-scheme: dark)"), chosen = null;
  function valid(v) { return v === "dark" || v === "light" ? v : null; }
  try { chosen = valid(localStorage.getItem(KEY)); } catch (e) { /* storage is off: the choice lasts until the page closes */ }
  function apply() {
    var dark = (chosen || "dark") === "dark", b = document.getElementById("theme");
    root.setAttribute("data-theme", dark ? "dark" : "light");
    if (b) { b.setAttribute("aria-label", b.getAttribute(dark ? "data-to-light" : "data-to-dark")); b.hidden = false; }
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", function (e) { if (e.key === KEY) { chosen = valid(e.newValue); apply(); } });
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("theme");
    if (!b) { return; }
    apply();
    b.addEventListener("click", function () {
      chosen = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem(KEY, chosen); } catch (e) { /* see above */ }
      apply();
    });
    /* Escape hides the tooltip until the pointer or focus comes back. */
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { b.classList.add("notip"); } });
    ["mouseleave", "blur"].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove("notip"); }); });
  });
})();
