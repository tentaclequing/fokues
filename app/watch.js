/* The sand watch on the Focus page and in the focus window. Own drawing. Lime sand runs out at the top, pink sand piles up below.
   Awake while running, asleep when paused, smiling when the time is up, then diving. Styles: app.css. */
(function () {
  "use strict";
  var SVG = '<svg viewBox="0 0 200 264" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><clipPath id="ct"><path d="M44 30H156C154 76 130 100 104 118Q100 121 96 118C70 100 46 76 44 30Z"/></clipPath><clipPath id="cw"><path d="M42 30H158C157 76 134 104 110 122Q104 132 110 142C134 160 157 188 158 236H42C43 188 66 160 90 142Q96 132 90 122C66 104 43 76 42 30Z"/></clipPath><clipPath id="cb"><path d="M100 146C128 150 156 190 157 236H43C44 190 72 150 100 146Z"/></clipPath><path d="M32 30H168C168 78 140 108 117 124Q109 132 117 140C140 156 168 186 168 234H32C32 186 60 156 83 140Q91 132 83 124C60 108 32 78 32 30Z" fill="#41443e"/><g class="sea" clip-path="url(#cw)"><g class="water"><path class="sway" d="M0 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0V220H0Z" fill="#7fd6ff"/></g></g><g clip-path="url(#ct)"><g class="sandtop"><path class="sway" d="M0 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0V140H0Z" fill="#dcff3e"/></g></g><circle class="drop" cx="100" cy="124" r="5" fill="#dcff3e"/><path class="fall" d="M100 123V232" stroke="#ff1f8f" stroke-width="7" stroke-linecap="round"/><g clip-path="url(#cb)"><g class="bottom"><path class="sway" d="M0 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0q15 -7 30 0t30 0V140H0Z" fill="#ff1f8f"/></g></g><rect x="18" y="8" width="164" height="28" rx="10" fill="currentColor"/><rect x="18" y="228" width="164" height="28" rx="10" fill="currentColor"/><g class="low" clip-path="url(#cw)" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="1.6"><circle cx="62" cy="212" r="3"/><circle cx="139" cy="212" r="2.4"/><circle cx="70" cy="212" r="2"/></g><g class="high" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="1.6"><circle cx="133" cy="164" r="4.6"/><circle cx="133" cy="164" r="3"/><circle cx="133" cy="164" r="3.8"/></g><g class="face"><g class="gear"><path d="M40 186H160" stroke="#111" stroke-width="7"/><path d="M86 188H114" stroke="#111" stroke-width="13"/><path d="M86 188H114" stroke="#dcff3e" stroke-width="8"/><circle cx="72" cy="188" r="21" fill="#dcff3e" stroke="#111" stroke-width="3"/><circle cx="128" cy="188" r="21" fill="#dcff3e" stroke="#111" stroke-width="3"/><circle cx="72" cy="188" r="15" fill="#fff"/><circle cx="128" cy="188" r="15" fill="#fff"/></g><g class="awake"><g class="blink"><circle cx="72" cy="188" r="15" fill="#fff"/><circle cx="128" cy="188" r="15" fill="#fff"/><g class="look" fill="#111"><circle cx="72" cy="188" r="7"/><circle cx="128" cy="188" r="7"/></g></g></g><g class="relaxed"><circle cx="72" cy="188" r="15" fill="#fff"/><circle cx="128" cy="188" r="15" fill="#fff"/><circle cx="72" cy="192" r="7" fill="#111"/><circle cx="128" cy="192" r="7" fill="#111"/><path class="lids" d="M56 186.500A16 16 0 0 1 88 186.500Q72 194 56 186.500ZM112 186.500A16 16 0 0 1 144 186.500Q128 194 112 186.500Z"/><path d="M90 205Q100 214 110 205" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M90 205Q100 214 110 205" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/></g><path class="ooh" d="M100 196a6.500 8.500 0 1 0 .01 0Z" fill="#111" stroke="#fff" stroke-width="2.500"/><path class="smile" d="M86 200H114A14 13 0 0 1 86 200Z" fill="#111" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/><g class="asleep" fill="none" stroke-width="4" stroke-linecap="round"><path d="M59 188Q72 199 85 188M115 188Q128 199 141 188M95 207H105"/></g><g class="gear" fill="none" stroke-linejoin="round"><path d="M113 207H136Q153 207 153 190V163" stroke="#111" stroke-width="11"/><path d="M113 207H136Q153 207 153 190V164.500" stroke="#dcff3e" stroke-width="7"/><path d="M153 175V164.500" stroke="#ff1f8f" stroke-width="7"/></g><circle class="snore" cx="96" cy="207" r="8" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="1.6"/></g></svg>';
  /* Height of the sand surface for every 5% of sand in that half, so equal time moves equal amounts of sand. */
  var TOP = [128, 105.2, 98.6, 93.6, 89.0, 85.0, 81.2, 77.8, 74.4, 71.2, 68.0, 65.0, 62.0, 59.2, 56.2, 53.4, 50.6, 47.8, 45.2, 42.4, 40.0];
  var BOTTOM = [238, 228.8, 225.6, 222.3, 219.1, 215.9, 212.4, 209.2, 205.8, 202.3, 198.9, 195.2, 191.6, 187.7, 183.6, 179.3, 174.8, 170.1, 164.5, 158.0, 140];
  var WATER = [212.0, 206.0, 200.2, 193.9, 187.6, 180.8, 173.0, 164.4, 153.5, 128.0, 107.7, 97.3, 89.0, 81.6, 75.0, 68.4, 62.4, 56.6, 50.9, 45.2, 40];
  var SEABED = 214, BLUB = 134, SETTLE = .03;
  function level(list, share) { var x = Math.min(1, Math.max(0, share)) * 20, i = Math.min(19, Math.floor(x)); return list[i] + (list[i + 1] - list[i]) * (x - i); }
  function down(e, px) { e.style.transform = "translateY(" + px.toFixed(2) + "px)"; }

  var count = 0;
  window.Watch = function (doc, onclick, key) {
    var el = doc.createElement("button");
    el.type = "button"; el.className = "watch"; el.setAttribute("data-f", key || "run");
    el.append(doc.importNode(new DOMParser().parseFromString(SVG.replace(/(id="|url\(#)c/g, "$1w" + (++count) + "c"), "image/svg+xml").documentElement, true));
    el.addEventListener("click", onclick);
    var top = el.querySelector(".sandtop"), bottom = el.querySelector(".bottom"), look = el.querySelector(".look"), water = el.querySelector(".water"), drop = el.querySelector(".drop"), lastBeat = null, lastTask = null;
    drop.addEventListener("animationend", function () { el.classList.remove("drip"); });
    var svg = el.querySelector("svg");
    /* s: left (share of time left, 1 without minutes), extra (time over, as a share of the planned time), running, started, name */
    svg.addEventListener("animationend", function (e) { if (e.target === svg) { el.classList.remove("hop"); } });
    return { el: el, hop: function () { el.classList.add("hop"); }, update: function (s) {
      down(top, level(TOP, s.left)); 
      /* Over time the sand settles as a seabed, water rises and the face goes diving. */
      var extra = s.extra || 0, sea = level(WATER, extra), settled = Math.min(1, extra / SETTLE);
      down(bottom, s.left ? level(BOTTOM, 1 - s.left) : BOTTOM[20] + (SEABED - BOTTOM[20]) * settled); down(water, sea);
      svg.style.setProperty("--low", Math.min(30, 212 - sea).toFixed(1) + "px"); svg.style.setProperty("--high", (164 - sea - 6).toFixed(1) + "px");
      el.classList.toggle("diving", extra >= SETTLE / 2); el.classList.toggle("wet", extra > 0); el.classList.toggle("deep", sea < BLUB);
      down(look, s.left ? 5 - 11 * s.left : 0);
      /* Calm: one single drop each time s.beat goes up by one. Not on the first look, nor for another task. */
      if (s.running && s.beat !== null && s.task === lastTask && s.beat === lastBeat + 1) { el.classList.add("drip"); }
      if (!s.running || s.beat === null) { el.classList.remove("drip"); }
      lastBeat = s.beat; lastTask = s.task;
      el.classList.toggle("running", s.running); el.classList.toggle("resting", !s.running && s.started); el.classList.toggle("empty", !s.left);
      if (el.getAttribute("aria-label") !== s.name) { el.setAttribute("aria-label", s.name); }
    } };
  };
})();
