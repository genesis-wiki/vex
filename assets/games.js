(function () {
  "use strict";
  var say = window.vexSay, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function start(v) {
    v.src = v.dataset.src;
    if (still || !window.IntersectionObserver) { v.controls = true; return; }
    var b = document.createElement("button"), held = false;
    function name() { b.textContent = say(v.paused ? "playfilm" : "stop"); }
    b.type = "button"; b.className = "copy";
    b.addEventListener("click", function () { held = !v.paused; if (held) v.pause(); else v.play(); });
    v.addEventListener("play", name); v.addEventListener("pause", name);
    v.parentNode.querySelector("figcaption").appendChild(b);
    name();
    new IntersectionObserver(function (l) {
      if (!l[l.length - 1].isIntersecting) v.pause();
      else if (!held) { var p = v.play(); if (p) p.catch(function () { v.controls = true; }); }
    }, { threshold: .4 }).observe(v);
  }
  addEventListener("load", function () { [].forEach.call(document.querySelectorAll(".film video"), start); });
})();
