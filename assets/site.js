(function () {
  "use strict";
  var d = document, root = d.documentElement, body = d.body, lang = body.dataset.lang;
  var say = window.vexSay = function (key) { var a = arguments; return window.VEX_TEXT[key].replace(/%(\d)/g, function (m, i) { return a[+i]; }); };
  d.getElementById("theme").addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.vexTheme = next; } catch (e) { /* storage can be off for local files */ }
    d.dispatchEvent(new CustomEvent("vex-theme"));
  });
  d.querySelectorAll(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.closest("figure").querySelector("pre").textContent, was = b.textContent;
      function done(ok) { b.textContent = say(ok ? "copied" : "notcopied"); setTimeout(function () { b.textContent = was; }, 1400); }
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  });
  var sides = d.querySelectorAll("pre:not(.out),.scroll,.listing");
  function more(e) {
    var rest = e.scrollWidth - e.clientWidth;
    e.classList.toggle("more-r", rest - e.scrollLeft > 3);
    e.classList.toggle("more-l", rest > 3 && e.scrollLeft > 3);
  }
  var sized = new ResizeObserver(function (l) { l.forEach(function (x) { more(x.target); }); });
  sides.forEach(function (e) { more(e); sized.observe(e); e.addEventListener("scroll", function () { more(e); }, { passive: true }); });
  if (d.fonts) d.fonts.ready.then(function () { sides.forEach(more); });
  var langs = d.querySelector(".langs");
  if (langs) {
    d.addEventListener("click", function (e) { if (!langs.contains(e.target)) langs.open = false; });
    langs.addEventListener("keydown", function (e) { if (e.key === "Escape") { langs.open = false; langs.firstElementChild.focus(); } });
  }
  var side = d.querySelector(".side details");
  if (side && matchMedia("(max-width:820px)").matches) side.open = false;
  var toc = d.querySelector(".toc");
  if (toc) {
    var links = [].slice.call(toc.querySelectorAll("a")), heads = links.map(function (a) { return d.getElementById(a.getAttribute("href").slice(1)); });
    var mark = function () {
      var at = -1;
      heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < 150) at = i; });
      links.forEach(function (a, i) { a.classList.toggle("here", i === at); });
    };
    addEventListener("scroll", mark, { passive: true });
    mark();
  }
  var dlg = d.getElementById("search"), input = dlg.querySelector("input"), list = d.getElementById("hits"), on = 0, asked = false;
  function open() {
    if (!asked) {
      asked = true;
      var s = d.createElement("script");
      s.src = body.dataset.root + "assets/search-" + lang + ".js";
      s.onload = draw;
      d.head.appendChild(s);
    }
    dlg.showModal();
    input.select();
  }
  d.getElementById("search-open").addEventListener("click", open);
  addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!dlg.open) open(); }
    else if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(d.activeElement.tagName) && !dlg.open) { e.preventDefault(); open(); }
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  function add(parent, tag, text, word) {
    var el = d.createElement(tag), i = word ? text.toLowerCase().indexOf(word) : -1;
    if (i < 0) el.textContent = text;
    else {
      if (tag === "span" && i > 46) { text = "…" + text.slice(i - 40); i = text.toLowerCase().indexOf(word); }
      el.append(text.slice(0, i));
      var m = d.createElement("mark");
      m.textContent = text.slice(i, i + word.length);
      el.append(m, text.slice(i + word.length));
    }
    parent.appendChild(el);
  }
  function draw() {
    var q = input.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    list.textContent = "";
    on = 0;
    if (!q || !window.VEX_INDEX) return;
    var found = [];
    window.VEX_INDEX.forEach(function (r) {
      var title = (r[1] || r[0]).toLowerCase(), all = (r[0] + " " + r[1] + " " + r[3]).toLowerCase(), score = 0;
      for (var i = 0; i < words.length; i++) {
        if (all.indexOf(words[i]) < 0) return;
        score += title === words[i] ? 40 : title.indexOf(words[i]) === 0 ? 20 : title.indexOf(words[i]) > 0 ? 12 : 1;
      }
      found.push([score + (r[1] ? 0 : 2), r]);
    });
    found.sort(function (a, b) { return b[0] - a[0]; });
    found.slice(0, 12).forEach(function (f, i) {
      var r = f[1], li = d.createElement("li"), a = d.createElement("a");
      a.href = body.dataset.up + r[2];
      if (!i) a.className = "on";
      add(a, "b", r[1] ? r[0] + (lang === "zh" || lang === "zh-tw" || lang === "ja" ? "\uff1a" : ": ") + r[1] : r[0], words[0]);
      add(a, "span", r[3], words[0]);
      a.addEventListener("click", function () { dlg.close(); });
      li.appendChild(a);
      list.appendChild(li);
    });
    if (!found.length) { var none = d.createElement("li"); none.className = "none"; none.textContent = list.dataset.none + (lang.startsWith("zh") ? "“" : " “") + input.value + "”"; list.appendChild(none); }
  }
  input.addEventListener("input", draw);
  input.addEventListener("keydown", function (e) {
    var a = list.querySelectorAll("a");
    if (!a.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      a[on].className = "";
      on = (on + (e.key === "ArrowDown" ? 1 : a.length - 1)) % a.length;
      a[on].className = "on";
      a[on].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); a[on].click(); }
  });
})();
