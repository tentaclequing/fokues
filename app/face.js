/* The little face on the "I'm stuck" button and in its question box. Own drawing, same family as the sand watch.
   Pleading by default: big shiny eyes, raised brows, small sad mouth. app.css makes it smile. Decoration only, so hidden from screen readers. */
(function () {
  "use strict";
  var SVG = '<svg xmlns="http://www.w3.org/2000/svg" class="face-mini" viewBox="0 0 64 48" aria-hidden="true" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round">' +
    '<path class="brows" d="M7 13Q15 12 21 5M57 13Q49 12 43 5"/>' +
    '<g class="eyes" fill="#111" stroke="none"><circle cx="19" cy="26" r="11"/><circle cx="45" cy="26" r="11"/><g fill="none" stroke="#ff8cc6" stroke-width="2.6"><path d="M12.500 30.500Q19 37.500 25.500 30.500M38.500 30.500Q45 37.500 51.500 30.500"/></g><g class="shine" fill="#fff"><circle cx="15.500" cy="21.500" r="4.300"/><circle cx="41.500" cy="21.500" r="4.300"/><circle cx="23.500" cy="27.500" r="2.100"/><circle cx="49.500" cy="27.500" r="2.100"/></g></g>' +
    '<path class="sad" d="M27.500 44Q32 39.500 36.500 44"/><path class="grin" d="M25 41Q32 48 39 41"/></svg>';
  window.Face = function (mood) {
    var svg = document.importNode(new DOMParser().parseFromString(SVG, "image/svg+xml").documentElement, true);
    if (mood) { svg.classList.add(mood); }
    return svg;
  };
})();
