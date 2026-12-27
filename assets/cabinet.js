(function () {
  "use strict";
  var d = document, still = matchMedia("(prefers-reduced-motion:reduce)").matches, HOME = window.VEX_HOME, say = window.vexSay;
  function el(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function Snake(o) {
    var W = o.w, H = o.h, CELLS = W * H, S = this;
    S.best = 0; S.seed = o.seed; S.auto = false;
    S.reset = function () {
      var row = (H >> 1) * W;
      S.grid = new Uint8Array(CELLS);
      S.body = [row + 3, row + 4, row + 5];
      S.body.forEach(function (c) { S.grid[c] = 1; });
      S.food = row + o.food; S.grid[S.food] = 2;
      S.heading = 1; S.turns = []; S.score = 0;
      S.state = S.auto ? "playing" : "ready";
    };
    S.head = function () { return S.body[S.body.length - 1]; };
    S.over = function () { return S.state === "dead" || S.state === "won"; };
    function next(cell, dir) {
      var x = cell % W + [0, 1, 0, -1][dir], y = Math.floor(cell / W) + [-1, 0, 1, 0][dir];
      return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
    }
    function feed() {
      S.seed = (Math.imul(S.seed, 1103515245) + 12345) & 0x7fffffff;
      var skip = (S.seed >> 16) % (CELLS - S.body.length);
      for (var c = 0; c < CELLS; c++) if (!S.grid[c] && !skip--) { S.food = c; S.grid[c] = 2; return; }
    }
    S.turn = function (dir) {
      var last = S.turns.length ? S.turns[S.turns.length - 1] : S.heading;
      if (S.over() || dir === (last + 2) % 4) return;
      if (dir !== last && S.turns.length < 2) S.turns.push(dir);
      S.state = "playing";
    };
    S.pause = function () { if (S.state === "playing") S.state = "paused"; };
    S.step = function () {
      if (S.state !== "playing") return;
      if (S.turns.length) S.heading = S.turns.shift();
      var c = next(S.head(), S.heading), ate = c >= 0 && S.grid[c] === 2;
      if (!open(c)) { S.state = "dead"; return; }
      if (!ate) S.grid[S.body.shift()] = 0;
      S.body.push(c); S.grid[c] = 1;
      if (!ate) return;
      S.best = Math.max(S.best, ++S.score);
      if (S.body.length === CELLS) S.state = "won"; else feed();
    };
    function open(c) { return c >= 0 && (S.grid[c] !== 1 || c === S.body[0]); }
    S.pilot = function () {
      var h = S.head(), x = S.food % W - h % W, y = Math.floor(S.food / W) - Math.floor(h / W);
      var free = function (d) { return d !== (S.heading + 2) % 4 && open(next(h, d)); };
      var want = [x > 0 ? 1 : -1, x < 0 ? 3 : -1, y > 0 ? 2 : -1, y < 0 ? 0 : -1, S.heading, 1, 3, 2, 0];
      for (var i = 0; i < want.length; i++) if (want[i] >= 0 && free(want[i])) { if (i !== 4) { S.heading = want[i]; S.turns = []; } return; }
    };
    S.board = function () {
      var s = "", h = S.head();
      for (var i = 0; i < CELLS; i++) s += i === h ? "h" : ".bf"[S.grid[i]];
      return s;
    };
    S.reset();
  }
  var GUI = { w: 20, h: 15, food: 12, seed: 4242 }, CON = { w: 32, h: 18, food: 20, seed: 1337 };
  function status(s) {
    return "score=" + s.score + "  len=" + s.body.length + "  best=" + s.best + "  " + ({ ready: "up, down or right starts", paused: "PAUSED: P or an arrow goes on",
      dead: "GAME OVER: Enter plays again", won: "YOU FILLED THE BOARD: Enter plays again" }[s.state] || (s.auto ? "AUTOPILOT: an arrow takes over" : ""));
  }
  function paintGui(c, s) {
    var col = { ".": "#202224", b: "#62740a", h: "#acbc71", f: "#d83848" }, b = s.board();
    var put = function (t, x, y, how, ink) { c.textAlign = how; c.fillStyle = ink || "#a09ca8"; c.fillText(t, x, y); };
    c.fillStyle = "#1a181c"; c.fillRect(0, 0, 512, 420);
    c.fillStyle = "#544a58"; c.fillRect(14, 42, 484, 364);
    for (var i = 0; i < b.length; i++) { c.fillStyle = col[b[i]]; c.fillRect(17 + i % 20 * 24, 45 + Math.floor(i / 20) * 24, 22, 22); }
    c.fillStyle = "#241f26"; c.fillRect(0, 0, 512, 36);
    c.font = "14px Consolas, 'Cascadia Mono', monospace"; c.textBaseline = "top";
    put("SCORE " + s.score + "    BEST " + s.best + "    LEN " + s.body.length, 16, 12, "left", "#e8e8e8");
    if (s.auto) put("AUTOPILOT", 496, 12, "right");
    var says = { ready: ["UP, DOWN OR RIGHT TO START", "arrows or WASD: eat red, miss walls and tail", "Space autopilot   P pause   Esc quit"], paused: ["PAUSED", "P or an arrow goes on", "R restart   Esc quit"],
      dead: ["GAME OVER    score " + s.score, "Enter or R plays again", "Esc quit"], won: ["YOU FILLED THE BOARD    score " + s.score, "Enter or R plays again", "Esc quit"] }[s.state];
    if (!says) return;
    var top = 44 + (Math.floor(s.head() / 20) > 7 ? 2 : 9) * 24;
    c.fillStyle = "#241f26"; c.fillRect(64, top, 384, 96);
    says.forEach(function (t, n) { put(t, 256, top + 15 + n * 26, "center", n ? "" : "#e8e8e8"); });
  }
  function paintCon(c, s) {
    var col = { ".": "#262626", b: "#00af00", h: "#5fff00", f: "#ff0000" }, b = s.board();
    c.fillStyle = "#444444"; c.fillRect(0, 0, 544, 320);
    for (var i = 0; i < b.length; i++) { c.fillStyle = col[b[i]]; c.fillRect(16 + i % 32 * 16, 16 + Math.floor(i / 32) * 16, 16, 16); }
  }
  function Ring() {
    var r = this;
    r.buf = [0, 0, 0, 0, 0, 0, 0, 0]; r.head = r.tail = r.count = r.over = 0;
    r.push = function (c) { if (r.count === 8) { r.over++; return -1; } r.buf[r.tail] = c; r.tail = (r.tail + 1) % 8; r.count++; return 0; };
    r.pop = function () { if (r.count === 0) return -1; var c = r.buf[r.head]; r.head = (r.head + 1) % 8; r.count--; return c; };
  }
  function ringMain() {
    var r = new Ring(), out = "", s = "abcdefghijkl";
    for (var i = 0; i < s.length; i++) if (r.push(s.charCodeAt(i)) !== 0) break;
    out += "pushed=" + r.count + " ";
    while (r.count > 0) out += String.fromCharCode(r.pop());
    out += " over=" + r.over + "\n";
    return out + "slice=" + "abcde".slice(1, 4) + "\ndone over=" + r.over + "\n";
  }
  var NS = "http://www.w3.org/2000/svg";
  function wheel(box, r) {
    var g = "", used = function (i) { return (i - r.head + 8) % 8 < r.count; };
    var at = function (a, q) { a = (a - 90) * Math.PI / 180; return (100 + q * Math.cos(a)).toFixed(1) + " " + (100 + q * Math.sin(a)).toFixed(1); };
    for (var i = 0; i < 8; i++) {
      var a = i * 45 - 21.5, b = i * 45 + 21.5, m = at(i * 45, 66).split(" ");
      g += '<path class="' + (used(i) ? "on" : "off") + '" d="M' + at(a, 46) + "L" + at(a, 86) + "A86 86 0 0 1 " + at(b, 86) + "L" + at(b, 46) + "A46 46 0 0 0 " + at(a, 46) + 'Z"/>';
      if (used(i)) g += '<text x="' + m[0] + '" y="' + (+m[1] + 6) + '">' + String.fromCharCode(r.buf[i]) + "</text>";
    }
    [["head", r.head], ["tail", r.tail]].forEach(function (p, k) { var q = at(p[1] * 45 + (k ? 8 : -8), 94).split(" "); g += '<circle class="' + p[0] + '" cx="' + q[0] + '" cy="' + q[1] + '" r="4"/>'; });
    g += '<text class="n" x="100" y="99">' + r.count + '</text><text class="q" x="100" y="116">' + say("count") + '</text>';
    box.innerHTML = '<svg viewBox="0 0 200 200" role="img" aria-label="' + say("ringalt", r.count) + '">' + g + '</svg><p><i class="head"></i>head ' + r.head + ' <i class="tail"></i>tail ' + r.tail + "<br>over " + r.over + "</p>";
  }
  function portrait(bytes, name) {
    var v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), n = bytes.length, w = function (a) { return v.getUint16(a, true); }, q = function (a) { return v.getUint32(a, true); };
    var bad = "vex: invalid Windows x64 image layout\n", noimp = "vex: invalid or unsupported import table\n";
    if (n < 64 || w(0) !== 0x5a4d) return bad;
    var pe = q(60);
    if (pe < 64 || pe + 24 > n || q(pe) !== 0x4550 || w(pe + 4) !== 0x8664) return bad;
    var opt = pe + 24, size = w(pe + 20), count = w(pe + 6), end = opt + size + count * 40;
    if (count > 96 || size < 112 || end > n || w(opt) !== 0x20b) return bad;
    var headers = q(opt + 60), first = opt + size, imp = [0, 0], list = [], i;
    if (headers < end || headers > n) return bad;
    if (q(opt + 108) > 1) { if (size < 128) return bad; imp = [q(opt + 120), q(opt + 124)]; }
    for (i = 0; i < count; i++) if (q(first + i * 40 + 16)) list.push(first + i * 40);
    list.sort(function (a, b) { return q(a + 20) - q(b + 20); });
    var cursor = headers;
    for (i = 0; i < list.length; i++) { var from = q(list[i] + 20), len = q(list[i] + 16); if (from < cursor || from + len > n) return bad; cursor = from + len; }
    function map(rva) {
      if (rva < headers) return [rva, headers];
      for (var j = 0; j < list.length; j++) { var at = rva - q(list[j] + 12), l = q(list[j] + 16), b = q(list[j] + 20); if (at >= 0 && at < l) return [b + at, b + l]; }
      return null;
    }
    function text(a, stop) { var s = ""; while (a < stop && bytes[a] >= 32 && bytes[a] <= 126) s += String.fromCharCode(bytes[a++]); return s && a < stop && !bytes[a] ? s : ""; }
    var dlls = [], total = 0;
    if (imp[0] || imp[1]) {
      var dir = imp[0] ? map(imp[0]) : null, done = false;
      if (!dir || imp[1] > dir[1] - dir[0]) return noimp;
      for (var p = dir[0]; p + 20 <= dir[0] + imp[1]; p += 20) {
        if (!q(p) && !q(p + 4) && !q(p + 8) && !q(p + 12) && !q(p + 16)) { done = true; break; }
        var at = q(p + 12) ? map(q(p + 12)) : null, dll = at ? text(at[0], at[1]) : "";
        if (!dll) return noimp;
        var known = dlls.filter(function (x) { return x[0].toLowerCase() === dll.toLowerCase(); })[0];
        if (known) known[1]++; else dlls.push([dll, 1]);
        total++;
      }
      if (!done) return noimp;
    }
    var rule = "  " + "-".repeat(56) + "\n", num = function (x) { return String(x).padStart(8); };
    var row = function (b, l, s) { return "  " + num(b) + "  " + num(l) + "  " + s.padEnd(8) + "  " + "=".repeat(Math.max(1, Math.floor((l * 26 + Math.floor(n / 2)) / n))) + "\n"; };
    var out = "\n  Vex / Self Portrait\n  Image:\n    " + name + "\n\n  PE32+ / Windows x64     " + n + " B on disk\n\n    Offset     Bytes  Region    File share\n" + rule + row(0, headers, "headers");
    cursor = headers;
    list.forEach(function (s) {
      var b = q(s + 20), l = q(s + 16), nm = "";
      if (cursor < b) out += row(cursor, b - cursor, "gap");
      for (var j = 0; j < 8 && bytes[s + j]; j++) nm += String.fromCharCode(bytes[s + j]);
      out += row(b, l, nm);
      cursor = b + l;
    });
    if (cursor < n) out += row(cursor, n - cursor, "tail");
    out += rule + "            " + num(n) + "  total\n\n  Direct imports     DLLs: " + dlls.length + "   Descriptors: " + total + "\n";
    dlls.forEach(function (x) { out += "  " + x[0] + " [" + x[1] + "]\n"; });
    return out;
  }
  function compare(was, now) {
    var names = Object.keys(was).concat(Object.keys(now)).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(), out = "", n = [0, 0, 0];
    names.forEach(function (f) {
      if (!(f in was)) { out += "+\t" + f + "\n"; n[0]++; }
      else if (!(f in now)) { out += "-\t" + f + "\n"; n[1]++; }
      else if (was[f] !== now[f]) { out += "~\t" + f + "\n"; n[2]++; }
    });
    return out + "total added=" + n[0] + " removed=" + n[1] + " changed=" + n[2] + " old_skipped=0 new_skipped=0 old_links=0 new_links=0\n";
  }
  var units = [].slice.call(d.querySelectorAll(".unit")).map(function (box) {
    var u = { box: box, name: box.dataset.unit, glass: box.querySelector(".glass"), lamp: box.querySelector(".lamp"), mode: "idle", timer: 0 };
    u.keys = box.querySelector(".keys");
    u.play = u.keys.querySelector("[data-do=play]");
    u.take = u.keys.querySelector("[data-do=take]");
    u.say = function (mode, text) { u.mode = mode; box.dataset.mode = mode; u.lamp.lastElementChild.textContent = text; };
    u.stop = function () { clearInterval(u.timer); u.timer = 0; };
    u.run = function (ms, f, done) { u.stop(); u.timer = setInterval(function () { if (u.seen === false || d.hidden) return; if (f() === false) { u.stop(); if (done) done(); } }, ms); };
    u.rest = function () { u.stop(); u.play.textContent = u.words[0]; u.take.textContent = u.words[1]; u.say("idle", say("idle")); u.idle(); };
    u.words = [u.play.textContent, u.take.textContent];
    return u;
  });
  var by = {};
  units.forEach(function (u) { by[u.name] = u; });
  function begin(u) { units.forEach(function (o) { if (o !== u && o.mode === "yours") o.rest(); }); u.stop(); }
  function game(u, opts, paint) {
    var cv = u.glass.querySelector("canvas"), pic = u.glass.querySelector(".still"), says = u.glass.querySelector(".says code"), c = cv.getContext("2d"), pad = u.keys.querySelector(".pad"), s, n, ended, away = false;
    var first = says && says.textContent;
    function show() { paint(c, s); if (says) says.textContent = status(s); }
    function start(auto) { cv.hidden = false; pic.style.display = "none"; s = new Snake(opts); s.auto = auto; s.reset(); n = 0; }
    u.idle = function () { cv.hidden = true; pic.style.display = ""; pad.hidden = true; if (says) says.textContent = first; };
    u.playback = function () {
      start(true);
      u.run(says ? 90 : 55, function () {
        if (n >= (says ? 120 : 200) || s.over()) return false;
        s.pilot(); s.step(); n++; show();
      }, function () { u.say("idle", say("ended")); u.play.textContent = u.words[0]; });
    };
    u.takeover = function () {
      start(false); ended = 0; s.seed = Date.now() & 0x7fffffff;
      pad.hidden = !matchMedia("(pointer:coarse)").matches; show();
      u.glass.focus({ preventScroll: true });
      (function loop() {
        clearInterval(u.timer);
        u.timer = setInterval(function () {
          if (u.seen === false || d.hidden) return;
          var was = s.score;
          if (s.state === "playing") { if (s.auto) s.pilot(); s.step(); show(); ended = s.over() ? Date.now() : 0; }
          else if (!away && s.auto && s.over() && Date.now() - ended >= 1500) { s.reset(); show(); }   // the autopilot starts over by itself
          if (s.score !== was) loop();
        }, Math.max(45, 95 - s.score * 3));
      })();
    };
    var K = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 };
    u.key = function (k) {
      if (k in K) { s.auto = false; s.turn(K[k]); }
      else if (k === "p") { if (s.state === "paused") s.state = "playing"; else s.pause(); }
      else if (k === " ") { s.auto = !s.auto; if (s.over()) s.reset(); else if (s.auto) s.state = "playing"; }
      else if (k === "r" || (k === "enter" && s.over())) s.reset();
      else return false;
      show();
      return true;
    };
    addEventListener("blur", function () { away = true; if (u.mode === "yours") { s.pause(); show(); } });
    addEventListener("focus", function () { away = false; });
    function steer(k) { u.key(s.over() ? "enter" : k); }
    pad.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b && u.mode === "yours") steer("arrow" + b.dataset.turn); });
    var from = null;
    u.glass.addEventListener("pointerdown", function (e) { from = u.mode === "yours" ? [e.clientX, e.clientY] : null; });
    u.glass.addEventListener("pointerup", function (e) {
      if (!from || u.mode !== "yours") return;
      var x = e.clientX - from[0], y = e.clientY - from[1];
      if (Math.abs(x) + Math.abs(y) > 18) steer(Math.abs(x) > Math.abs(y) ? (x > 0 ? "arrowright" : "arrowleft") : (y > 0 ? "arrowdown" : "arrowup"));
    });
    u.hint = say("yoursgui");
  }
  if (by.snake_gui) game(by.snake_gui, GUI, paintGui);
  if (by.snake) game(by.snake, CON, paintCon);
  if (by.ring) (function (u) {
    var box = u.glass.querySelector(".wheel"), out = u.glass.querySelector("code"), full = out.textContent, r, extra = [], next;
    function idle() { r = new Ring(); "abcdefgh".split("").forEach(function (c) { r.push(c.charCodeAt(0)); }); wheel(box, r); out.textContent = full; extra.forEach(function (b) { b.remove(); }); extra = []; }
    u.idle = idle;
    u.playback = function () {
      r = new Ring();
      var i = 0, phase = 0, said = "> ring.exe\n", rest = full.split("\n").slice(2);
      wheel(box, r); out.textContent = said;
      u.run(190, function () {
        if (phase === 0) { if (r.push("abcdefghijkl".charCodeAt(i++)) !== 0) { phase = 1; said += "pushed=" + r.count + " "; } }
        else if (phase === 1) { said += String.fromCharCode(r.pop()); if (!r.count) { phase = 2; said += " over=" + r.over + "\n"; } }
        else if (rest.length) said += rest.shift() + "\n";
        else return false;
        wheel(box, r); out.textContent = said;
      }, function () { u.say("idle", say("ended")); u.play.textContent = u.words[0]; });
    };
    u.takeover = function () {
      r = new Ring(); next = 0;
      var log = [];
      function note(t) { log.push(t); log = log.slice(-6); out.textContent = log.join("\n"); wheel(box, r); }
      out.textContent = ""; wheel(box, r);
      extra = ["push", "pop"].map(function (w) {
        var b = el("button", "", w);
        b.type = "button";
        b.addEventListener("click", function () {
          if (w === "push") { var c = "abcdefghijklmnopqrstuvwxyz"[next++ % 26]; note("push('" + c + "') = " + r.push(c.charCodeAt(0))); }
          else { var g = r.pop(); note("pop() = " + (g < 0 ? g : "'" + String.fromCharCode(g) + "'")); }
        });
        u.keys.appendChild(b);
        return b;
      });
      extra[0].focus({ preventScroll: true });
    };
    u.hint = say("yoursring");
  })(by.ring);
  if (by.portrait) (function (u) {
    var code = u.glass.querySelector("code"), was = code.innerHTML, band = u.box.querySelector(".band"), pick = el("input");
    pick.type = "file"; pick.accept = ".exe,.dll"; pick.hidden = true;
    u.keys.appendChild(pick);
    u.words[1] = u.take.textContent = say("openfile");
    function light(row) {
      var m = row && /^\s+(\d+)\s+(\d+)/.exec(row.textContent), all = m && band.offsetWidth / +(/(\d+)  total/.exec(code.textContent) || [0, 1])[1];
      band.style.maskImage = band.style.webkitMaskImage = m ? "linear-gradient(90deg,rgb(0 0 0/.22) " + m[1] * all + "px,#000 0 " + (+m[1] + +m[2]) * all + "px,rgb(0 0 0/.22) 0)" : "";
    }
    code.addEventListener("pointerover", function (e) { var l = e.target.closest(".r[data-r]"); light(l); });
    u.glass.addEventListener("pointerleave", function () { light(null); });
    u.idle = function () { code.innerHTML = was; light(null); };
    u.playback = function () {
      code.innerHTML = was;
      var rows = [].slice.call(code.children), i = 0;
      rows.forEach(function (r) { r.style.visibility = "hidden"; });
      u.run(70, function () { if (i >= rows.length) return false; rows[i].style.visibility = ""; light(rows[i].dataset.r ? rows[i] : null); i++; }, function () { light(null); u.say("idle", say("ended")); u.play.textContent = u.words[0]; });
    };
    u.takeover = function () { pick.value = ""; pick.click(); u.rest(); };
    pick.addEventListener("change", function () {
      var f = pick.files[0];
      if (!f) return;
      begin(u); u.idle(); u.play.textContent = u.words[0];
      if (f.size > 16 * 1024 * 1024) { u.say("yours", say("readhere")); code.textContent = "vex: cannot read the running image (limit: 16 MiB)"; u.take.textContent = say("letgo"); return; }
      f.arrayBuffer().then(function (b) { code.textContent = portrait(new Uint8Array(b), f.name); u.say("yours", say("readhere")); u.take.textContent = say("letgo"); });
    });
    u.hint = "";
  })(by.portrait);
  if (by.snapdiff) (function (u) {
    var desk = u.glass.querySelector(".desk"), out = u.glass.querySelector("code"), full = out.textContent, F = HOME.files, was, now;
    function start() { was = {}; now = {}; Object.keys(F).forEach(function (f) { if (F[f][2]) was[f] = now[f] = F[f][0]; }); }
    function draw(live) {
      desk.replaceChildren(el("p", "", "project\\"));
      Object.keys(F).forEach(function (f) {
        var here = f in now, row = el("div", !here ? "gone" : !(f in was) ? "new" : now[f] !== was[f] ? "changed" : "");
        row.append(el("span", "", f.replace("/", "\\")), el("code", "", here ? now[f].slice(0, 16) : say("gone")));
        if (live) {
          var acts = el("span", "acts");
          [[say("edit"), here, function () { now[f] = F[f][now[f] === F[f][0] ? 1 : 0]; }], [say(here ? "delete" : "create"), true, function () { if (here) delete now[f]; else now[f] = F[f][0]; }]].forEach(function (a) {
            var b = el("button", "", a[0]); b.type = "button"; b.disabled = !a[1]; b.setAttribute("aria-label", a[0] + " " + f);
            b.addEventListener("click", function () {
              var at = [].indexOf.call(desk.querySelectorAll("button"), b);
              a[2](); draw(true); tell();
              desk.querySelectorAll("button")[at].focus({ preventScroll: true });
            });
            acts.append(b);
          });
          row.append(acts);
        }
        desk.append(row);
      });
    }
    function tell() { out.textContent = "> snapdiff diff before.vxs project\n" + compare(was, now); }
    u.idle = function () { desk.hidden = true; out.textContent = full; };
    u.playback = function () {
      start(); desk.hidden = false; draw(false);
      var parts = full.split("\n> "), n = 0, wait = 0;
      out.textContent = "";
      var steps = [function () { out.textContent = parts[0] + "\n"; }, function () { now["notes.txt"] = F["notes.txt"][1]; }, function () { delete now["old.log"]; }, function () { now["src/util.vx"] = F["src/util.vx"][0]; }, function () { out.textContent += "> " + parts[1]; }];
      u.run(650, function () { if (n >= steps.length) return ++wait < 3; steps[n++](); draw(false); }, function () { u.say("idle", say("ended")); u.play.textContent = u.words[0]; });
    };
    u.takeover = function () { start(); desk.hidden = false; draw(true); tell(); var b = desk.querySelector("button"); if (b) b.focus({ preventScroll: true }); };
    u.hint = say("yoursdiff");
  })(by.snapdiff);
  units.forEach(function (u) {
    u.idle();
    function play() { begin(u); u.idle(); u.play.textContent = say("stop"); u.say("playing", say("playing")); u.playback(); }
    u.play.addEventListener("click", function () { u.held = true; if (u.mode === "playing") u.rest(); else play(); });
    u.take.addEventListener("click", function () {
      u.held = true;
      if (u.mode === "yours") { u.rest(); return; }
      begin(u); u.idle();
      if (u.name !== "portrait") { u.play.textContent = u.words[0]; u.take.textContent = say("letgo"); u.say("yours", u.hint); }
      u.takeover();
    });
    if (!still && matchMedia("(hover:hover)").matches) {
      u.glass.addEventListener("pointerenter", function () { if (u.mode === "idle") { u.held = false; play(); } });
      u.box.addEventListener("pointerleave", function () { if (!u.held && u.mode !== "yours") u.rest(); });
    }
    u.box.addEventListener("keydown", function (e) {
      if (u.mode !== "yours") return;
      if (e.key === "Escape") { u.rest(); u.take.focus({ preventScroll: true }); }
      else if (!(u.key && !e.target.closest("button") && !e.ctrlKey && !e.metaKey && !e.altKey && u.key(e.key.toLowerCase()))) return;
      e.preventDefault();
    });
    if (window.IntersectionObserver) new IntersectionObserver(function (l) { u.seen = l[l.length - 1].isIntersecting; }).observe(u.glass);
  });
  var tabs = [].slice.call(d.querySelectorAll(".tabs button"));
  function choose(b, focus) {
    tabs.forEach(function (x) { var on = x === b, u = by[x.id.slice(4)]; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; if (!on && u.mode !== "idle") u.rest(); u.box.classList.toggle("on", on); });
    if (focus) b.focus();
  }
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () { choose(b); });
    b.addEventListener("keydown", function (e) {
      var to = { ArrowDown: i + 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      choose(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
  if (tabs.length) choose(tabs[0]);
  window.VexCabinet = {
    gui: function () { var s = new Snake(GUI), out = [], games = 0; s.auto = true; s.reset(); for (var i = 0; i < 200; i++) { s.pilot(); s.step(); if (s.over()) { games++; s.reset(); } out.push(s.board()); } return [out, s.score, s.body.length, games]; },
    live: function (seen, from, to) {
      for (var seed = from; seed <= to; seed++) {
        var s = new Snake(GUI), at = 0;
        s.seed = seed; s.auto = true;
        if (s.board() === seen[0]) at++;
        s.state = "playing";
        for (var n = 0; n < seen.length * 2 && at < seen.length && !s.over(); n++) { s.pilot(); s.step(); if (s.board() === seen[at]) at++; }
        if (at === seen.length) return seed;
      }
      return 0;
    },
    con: function () { var s = new Snake(CON), out = [], says = []; s.auto = true; s.reset(); for (var n = 0; n < 120 && !s.over(); n++) { s.pilot(); s.step(); out.push(s.board()); says.push(status(s)); } return [out, says]; },
    ring: ringMain, portrait: function (b64, name) { return portrait(window.vexBytes(b64), name); }, compare: compare
  };
})();
