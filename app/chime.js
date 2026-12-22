/* What happens when time is up: a sound and, if wanted, a notification. All sounds are made here, there are no sound files.
   Calm: a soft singing bowl. Dark: a distant church bell. Light: three small bells. */
(function () {
  "use strict";
  var SOUND = "focuspocus.sound", NOTIFY = "focuspocus.notify", ctx = null, stopTimer = 0;
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, on) { try { localStorage.setItem(key, on ? "yes" : "no"); } catch (e) { /* lasts until the page closes */ } prefs[key] = on; }
  var prefs = {}; prefs[SOUND] = read(SOUND) !== "no"; prefs[NOTIFY] = read(NOTIFY) === "yes";
  addEventListener("storage", function (e) { if (e.key === SOUND) { prefs[SOUND] = e.newValue !== "no"; } if (e.key === NOTIFY) { prefs[NOTIFY] = e.newValue === "yes"; } });

  function envelope(c, out, points, t) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    points.forEach(function (p) { g.gain.exponentialRampToValueAtTime(p[1], t + p[0]); });
    g.connect(out);
    return g;
  }
  function tone(c, out, type, freq, t, length) {
    var o = c.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.connect(out); o.start(t); o.stop(t + length);
    return o;
  }
  /* Two slightly different tones per partial make the slow shimmer of a bowl. */
  function bowl(c, out, t) {
    [[196, 0.16, 7], [530, 0.05, 4.5], [1010, 0.012, 2.5]].forEach(function (p) {
      var g = envelope(c, out, [[0.35, p[1]], [p[2], 0.0001]], t);
      tone(c, g, "sine", p[0], t, p[2]); tone(c, g, "sine", p[0] + 0.9, t, p[2]);
    });
    return 7;
  }
  /* Dark: a church bell far away. The third partial is a minor third, which gives real church bells their gloom.
     A quiet organ chord in D minor swells up behind it. */
  function toll(c, out, t) {
    [[73.4, 0.14, 3.6], [146.8, 0.2, 3.2], [174.6, 0.13, 2.6], [220, 0.08, 2], [293.7, 0.13, 1.7], [440, 0.05, 1], [587, 0.03, 0.7]].forEach(function (p) {
      tone(c, envelope(c, out, [[0.012, p[1]], [p[2], 0.0001]], t), "sine", p[0], t, p[2]);
    });
    var low = c.createBiquadFilter();
    low.type = "lowpass"; low.frequency.value = 900; low.connect(out);
    [146.8, 174.6, 220].forEach(function (f) { tone(c, envelope(c, low, [[1.1, 0.035], [2, 0.03], [3.6, 0.0001]], t + 0.3), "sawtooth", f, t + 0.3, 3.6); });
    return 4;
  }
  /* Light: three small bells going up, with a soft start so they do not sting. */
  function bells(c, out, t) {
    [[0, 659.3], [0.2, 784], [0.4, 1046.5]].forEach(function (n) {
      [[1, 0.2, 1.6], [2.76, 0.035, 0.7]].forEach(function (p) {
        tone(c, envelope(c, out, [[0.015, p[1]], [p[2], 0.0001]], t + n[0]), "sine", n[1] * p[0], t + n[0], p[2]);
      });
    });
    return 2.1;
  }
  function sound(c, out, t, look) { return (look === "calm" ? bowl : look === "light" ? bells : toll)(c, out, t); }
  /* Resolves to false when the browser does not allow sound yet, which it does after the first click on the page. */
  async function play(look) {
    try {
      ctx = ctx || new AudioContext();
      clearTimeout(stopTimer);
      await Promise.race([ctx.resume(), new Promise(function (r) { setTimeout(r, 1000); })]);
      if (ctx.state !== "running") { return false; }
      var length = sound(ctx, ctx.destination, ctx.currentTime + 0.05, look);
      stopTimer = setTimeout(function () { ctx.suspend(); }, (length + 1) * 1000);
      return true;
    } catch (e) { return false; }
  }
  function canNotify() { return "Notification" in window; }
  function notify(title, onclick) {
    if (!prefs[NOTIFY] || !canNotify() || Notification.permission !== "granted") { return; }
    try {
      var n = new Notification("Time's up", { body: title, tag: "fokues", renotify: true, silent: prefs[SOUND] });
      n.onclick = function () { window.focus(); n.close(); onclick(); };
    } catch (e) { /* phones do not allow this kind */ }
  }
  window.Chime = {
    build: sound, play: play, canNotify: canNotify,
    soundOn: function () { return prefs[SOUND]; }, setSound: function (on) { write(SOUND, on); },
    notifyOn: function () { return prefs[NOTIFY] && canNotify() && Notification.permission === "granted"; }, setNotify: function (on) { write(NOTIFY, on); },
    ring: function (title, look, onclick) { if (prefs[SOUND]) { play(look); } notify(title, onclick); }
  };
})();
