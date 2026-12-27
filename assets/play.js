(function () {
  "use strict";
  var d = document, say = window.vexSay, here = d.currentScript.src, code;
  function load() {
    return code = code || new Promise(function (ok, no) {
      var s = d.createElement("script");
      s.src = new URL("vexbox.js", here).href;
      s.onload = ok; s.onerror = function () { code = null; no(new Error("vexbox.js")); };
      d.head.appendChild(s);
    });
  }
  function hex(b) { return [].map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); }
  d.querySelectorAll(".inside").forEach(function (box) {
    var screen = box.querySelector(".screen"), still = [].slice.call(screen.childNodes), button = box.querySelector("button"), lamp = box.querySelector(".lamp"), run = null, turn = 0;
    function tell(on, text) { box.classList.toggle("on", on); lamp.lastElementChild.textContent = text; button.textContent = say(on ? "stop" : "boxplay"); }
    function back(text) { turn++; run = null; screen.replaceChildren.apply(screen, still); tell(false, text); }
    button.addEventListener("click", function () {
      if (box.classList.contains("on")) { var r = run; back(say("idle")); if (r) r.stop(); return; }
      var mine = ++turn, exe;
      tell(true, say("boxload"));
      Promise.all([load(), fetch(box.dataset.exe).then(function (a) { if (!a.ok) throw new Error(a.status); return a.arrayBuffer(); })]).then(function (got) {
        exe = got[1];
        return window.crypto && crypto.subtle ? crypto.subtle.digest("SHA-256", exe).then(hex) : box.dataset.sha;
      }).then(function (sha) {
        if (mine !== turn) return;
        if (sha !== box.dataset.sha) { back(say("boxother")); return; }
        run = window.VexBox.run(new Uint8Array(exe), screen, { name: box.dataset.name, keys: box.dataset.keys.split("|").map(function (k) { var a = k.split(" "); return { code: a[0], label: a[1] }; }) });
        run.focus();
        tell(true, say("boxruns"));
        run.done.then(function (end) { if (mine === turn) back(end.stopped ? say("boxstopped", end.stopped) : say("boxended", end.status)); });
      }).catch(function (e) { if (mine === turn) back(say("boxstopped", e.message)); });
    });
  });
})();
