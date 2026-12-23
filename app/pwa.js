/* Installing, offline use and new versions. The app works without any of it. */
(function () {
  "use strict";
  var row = document.getElementById("install-row"), button = document.getElementById("install"), text = document.getElementById("install-text"), offer = null;
  var installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  /* What to do in browsers that do not let a page install itself. */
  function help() {
    var ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1, move = " Your tasks don't move along by themselves: save a backup here and load it there.";
    if (/iPhone|iPad|iPod/.test(ua) || navigator.standalone === false && touch) {
      return "In Safari, tap Share, then \"Add to Home Screen\"." + move + " Without installing, Safari may delete your tasks after a week without use.";
    }
    if (/Firefox/.test(ua)) {
      return /Android/.test(ua) ? "Open the Firefox menu and look for \"Add to Home screen\" or \"Install\"."
        : /Windows/.test(ua) ? "Use the web apps button in Firefox's address bar."
        : "Firefox can't install web apps on this system yet. You can keep foküs as a bookmark or pinned tab, and it opens without internet too. If you want it as an app, open it in Chrome or Edge." + move;
    }
    if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) { return "In Safari, open the File menu and choose \"Add to Dock\"." + move; }
    return "Your browser doesn't offer to install foküs right now. It may be installed already. Otherwise, look for \"Install\" or \"Add to Home screen\" in the browser's menu.";
  }
  function explain(open) { text.textContent = open ? help() : ""; text.hidden = !open; button.setAttribute("aria-expanded", String(open)); }
  row.hidden = installed;
  explain(false);
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); offer = e; explain(false); });
  addEventListener("appinstalled", function () { offer = null; row.hidden = true; });
  button.addEventListener("click", function () {
    if (offer) { offer.prompt(); offer = null; } else { explain(text.hidden); }
  });
  /* Asks the browser not to clear the tasks when space gets low. */
  if (installed && navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(function () {}); }

  if (!("serviceWorker" in navigator) || !window.isSecureContext) { return; }
  var agreed = false;
  function tell(worker) {
    var box = document.getElementById("status"), b = document.createElement("button"), s = document.createElement("span");
    if (box.childNodes.length) { setTimeout(function () { tell(worker); }, 5000); return; } /* another message comes first */
    s.textContent = "A new version is ready."; b.type = "button"; b.textContent = "Reload";
    b.addEventListener("click", function () { agreed = true; worker.postMessage("switch"); });
    box.replaceChildren(s, b);
  }
  navigator.serviceWorker.addEventListener("controllerchange", function () { if (agreed) { location.reload(); } });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
    function watch(w) { w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) { tell(w); } }); }
    if (reg.waiting && navigator.serviceWorker.controller) { tell(reg.waiting); }
    if (reg.installing) { watch(reg.installing); }
    reg.addEventListener("updatefound", function () { if (reg.installing) { watch(reg.installing); } });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) { reg.update().catch(function () {}); } });
  }).catch(function () { /* the app works without it */ });
})();
