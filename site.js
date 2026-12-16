/* Nathan Tran — site behaviour.
   Theme switch, top bar, phone menu, the highlights carousel and the project section bar. */

/* ── light / dark ─────────────────────────────────────────────── */
(function () {
  var root = document.documentElement;
  function label() {
    var light = root.getAttribute("data-theme") === "light";
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
      b.setAttribute("aria-pressed", String(light));
    });
  }
  document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      label();
    });
  });
  label();
})();

/* ── top bar turns solid once the night banner scrolls away ───── */
(function () {
  var top = document.querySelector(".top"), night = document.querySelector(".hero-x");
  if (!top) return;
  function check() {
    var edge = night ? night.getBoundingClientRect().bottom : 0;
    top.classList.toggle("solid", edge < 76);
  }
  addEventListener("scroll", check, { passive: true }); addEventListener("resize", check); check();

  var btn = document.querySelector(".menu-btn"), sheet = document.querySelector(".sheet");
  if (!btn || !sheet) return;
  function set(open) {
    sheet.classList.toggle("open", open); document.body.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
    if (open) { var f = sheet.querySelector("a"); if (f) f.focus(); }
  }
  btn.addEventListener("click", function () { set(!sheet.classList.contains("open")); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("open")) { set(false); btn.focus(); } });
  sheet.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
})();

/* ── highlights carousel ─────────────────────────────────────────
   Apple-style: one card at a time, a progress pill on the current dot,
   a pause button, and it stops for good once you take over. */
(function () {
  var car = document.querySelector("[data-car]"); if (!car) return;
  var track = car.querySelector("[data-track]"), slides = [].slice.call(track.children);
  var dots = [].slice.call(car.querySelectorAll(".dot")), pp = car.querySelector("[data-pp]");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = 0, playing = !reduce, t0 = 0, DUR = 6000, raf = 0, visible = false;
  function setPP() { pp.setAttribute("aria-pressed", String(!playing)); pp.setAttribute("aria-label", playing ? "Pause the slideshow" : "Play the slideshow"); }
  function mark(i) {
    cur = i;
    dots.forEach(function (d, k) { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); d.style.removeProperty("--p"); });
  }
  function go(i, user) {
    i = (i + slides.length) % slides.length;
    track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: reduce ? "auto" : "smooth" });
    mark(i); t0 = performance.now();
    if (user) stop();
  }
  function tick(now) {
    if (!playing) return;
    var p = Math.min(1, (now - t0) / DUR), d = dots[cur]; if (d) d.firstChild.style.setProperty("--p", p);
    if (p >= 1) go(cur + 1);
    raf = requestAnimationFrame(tick);
  }
  function play() { if (reduce) return; playing = true; setPP(); t0 = performance.now() - (parseFloat((dots[cur].firstChild.style.getPropertyValue("--p")) || 0) * DUR); cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(tick); }
  function stop() { playing = false; setPP(); cancelAnimationFrame(raf); }
  dots.forEach(function (d, k) { d.addEventListener("click", function () { go(k, true); }); });
  pp.addEventListener("click", function () { playing ? stop() : play(); });
  if (reduce) pp.hidden = true;
  /* keep the dots honest when someone swipes or scrolls the row */
  var st; track.addEventListener("scroll", function () {
    clearTimeout(st); st = setTimeout(function () {
      var x = track.scrollLeft, best = 0, bd = 1e9;
      slides.forEach(function (s, k) { var dd = Math.abs(s.offsetLeft - slides[0].offsetLeft - x); if (dd < bd) { bd = dd; best = k; } });
      if (best !== cur) { mark(best); t0 = performance.now(); }
    }, 120);
  }, { passive: true });
  ["pointerdown", "wheel", "touchstart"].forEach(function (ev) { track.addEventListener(ev, function (e) { if (ev !== "wheel" || Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true }); });
  car.addEventListener("focusin", function (e) { if (e.target.closest(".hcard")) stop(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && playing) { t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf);
  }, { threshold: .35 }).observe(car);
  document.addEventListener("visibilitychange", function () { if (document.hidden) cancelAnimationFrame(raf); else if (playing && visible) { t0 = performance.now(); raf = requestAnimationFrame(tick); } });
  mark(0); setPP();
})();

/* ── section bar: mark the section you're reading ───────────────── */
(function () {
  var links = [].slice.call(document.querySelectorAll(".localnav .secs a"));
  if (!links.length || !("IntersectionObserver" in window)) return;
  var map = {};
  links.forEach(function (a) { var el = document.getElementById(a.getAttribute("href").slice(1)); if (el) map[el.id] = a; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove("on"); a.removeAttribute("aria-current"); });
      var a = map[e.target.id]; if (a) { a.classList.add("on"); a.setAttribute("aria-current", "location"); }
    });
  }, { rootMargin: "-150px 0px -60% 0px" });
  Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
})();
