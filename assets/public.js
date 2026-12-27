(function () {
  "use strict";
  var d = document;
  function unfold() {
    var e = location.hash && d.getElementById(location.hash.slice(1));
    if (e && e.tagName === "DETAILS") { e.open = true; e.scrollIntoView(); }
  }
  addEventListener("hashchange", unfold);
  d.querySelectorAll('.side a[href^="#"]').forEach(function (a) { a.addEventListener("click", function () { setTimeout(unfold, 0); }); });
  if (d.querySelector(".sheet")) unfold();
  var pic = d.querySelector(".rail .pic"), probe = d.getElementById("probe");
  if (!pic) return;
  pic.addEventListener("pointermove", function (e) {
    var r = pic.getBoundingClientRect(), x = Math.floor(e.clientX - r.left), y = Math.floor(e.clientY - r.top), top = d.createElement("b");
    if (x < 0 || x > 255 || y < 0) return;
    top.textContent = "vex.exe 0x" + (y * 256 + x).toString(16).toUpperCase().padStart(6, "0");
    probe.replaceChildren(top, window.vexSay("wrongplace"));
    probe.hidden = false;
    probe.style.transform = "translate(" + (x + 18) + "px," + (y + 14) + "px)";
  });
  pic.addEventListener("pointerleave", function () { probe.hidden = true; });
})();
