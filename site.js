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
    top.classList.toggle("solid", edge < 76 || scrollY > 24);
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
  if (!links.length || document.querySelector(".tabp") || !("IntersectionObserver" in window)) return;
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

/* ── gaze demo in the hero ─────────────────────────────────────────
   The cursor stands in for the eyes. A fixation is the pointer staying
   within a small radius; dwelling on a part of the headset fills its
   ring and the "agent" explains it, the same dwell-then-help loop as the
   Attention-Aware AI Agent. Touch and keyboard open the cards directly. */
(function () {
  var hero = document.querySelector(".hero-x"), demo = document.querySelector("[data-gaze]");
  if (!hero || !demo) return;
  var tilt = demo.querySelector("[data-tilt]"), spots = [].slice.call(demo.querySelectorAll(".hs"));
  var cards = {}; spots.forEach(function (b) { cards[b.dataset.hs] = document.getElementById(b.getAttribute("aria-controls")); });
  var ret = hero.querySelector(".reticle"), cv = hero.querySelector(".gaze-trail"), ctx = cv && cv.getContext("2d");
  var H = {}; [].forEach.call(demo.querySelectorAll("[data-h]"), function (d) { H[d.dataset.h] = d; });
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var open = null, trail = [], fx = { x: 0, y: 0, t: 0 }, dwell = { k: null, t: 0 }, last = 0, raf = 0, px = -1, py = -1;
  var DWELL = 750, R = 42;

  function show(k, by) {
    if (open === k) return;
    spots.forEach(function (b) { var on = b.dataset.hs === k; b.setAttribute("aria-expanded", String(on)); if (!on) b.style.setProperty("--d", 0); });
    Object.keys(cards).forEach(function (c) { cards[c].classList.toggle("on", c === k); });
    open = k;
    if (H.ag) H.ag.textContent = k ? "Explaining" : "Watching";
  }
  spots.forEach(function (b) {
    b.addEventListener("click", function () { show(open === b.dataset.hs ? null : b.dataset.hs); });
    b.addEventListener("focus", function () { show(b.dataset.hs); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) show(null); });
  document.addEventListener("click", function (e) { if (open && !e.target.closest(".hs, .hs-card")) show(null); });

  function size() { if (!cv) return; var d = Math.min(devicePixelRatio || 1, 2); cv.width = hero.clientWidth * d; cv.height = hero.clientHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  size(); addEventListener("resize", size);

  function nearest(x, y) {
    var best = null, bd = 1e9;
    spots.forEach(function (b) { var r = b.getBoundingClientRect(), h = hero.getBoundingClientRect(), dx = r.left + r.width / 2 - h.left - x, dy = r.top + r.height / 2 - h.top - y, d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = b; } });
    return bd < R ? best : null;
  }
  function frame(now) {
    raf = 0;
    if (ctx) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      trail = trail.filter(function (p) { return now - p.t < 900; });
      trail.forEach(function (p, i) {
        var a = 1 - (now - p.t) / 900;
        ctx.fillStyle = "rgba(41,151,255," + (a * .28) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, 3 + a * 3, 0, 6.283); ctx.fill();
      });
      if (trail.length > 1) {
        ctx.strokeStyle = "rgba(142,197,255,.35)"; ctx.lineWidth = 1; ctx.beginPath();
        trail.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
      }
    }
    var t = now - fx.t; H.fix && (H.fix.textContent = Math.min(9999, Math.round(t)) + " ms");
    hero.classList.toggle("fixed", t > 220);
    var b = nearest(px, py);
    if (b) {
      if (dwell.k !== b.dataset.hs) { dwell.k = b.dataset.hs; dwell.t = now; }
      var p = Math.min(1, (now - dwell.t) / DWELL); b.style.setProperty("--d", p);
      if (H.tgt) H.tgt.textContent = b.getAttribute("aria-label");
      if (p >= 1) show(b.dataset.hs);
    } else {
      if (dwell.k) { var ob = demo.querySelector('[data-hs="' + dwell.k + '"]'); if (ob && open !== dwell.k) ob.style.setProperty("--d", 0); }
      dwell.k = null; if (H.tgt) H.tgt.textContent = open ? demo.querySelector('[data-hs="' + open + '"]').getAttribute("aria-label") : "\u2013";
    }
    if (hero.classList.contains("gazing")) raf = requestAnimationFrame(frame);
  }
  if (fine) {
    hero.addEventListener("pointermove", function (e) {
      if (e.target.closest && e.target.closest(".news-side")) { hero.classList.remove("gazing", "fixed"); if (tilt) tilt.style.transform = ""; return; }
      var h = hero.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top, now = performance.now();
      hero.classList.add("gazing"); px = x; py = y;
      ret.style.transform = "translate(" + x + "px," + y + "px)";
      if (Math.hypot(x - fx.x, y - fx.y) > 30) { fx = { x: x, y: y, t: now }; }
      if (!reduce && now - last > 16) { trail.push({ x: x, y: y, t: now }); last = now; }
      if (H.xy) H.xy.textContent = Math.round(x) + ", " + Math.round(y);
      if (!reduce && tilt) {
        var r = demo.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        tilt.style.transform = "rotateY(" + (nx * 8).toFixed(2) + "deg) rotateX(" + (-ny * 6).toFixed(2) + "deg)";
      }
      if (!raf) raf = requestAnimationFrame(frame);
    });
    hero.addEventListener("pointerleave", function () {
      hero.classList.remove("gazing", "fixed"); px = py = -1e4; trail = [];
      if (tilt) tilt.style.transform = "";
      if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
      spots.forEach(function (b) { if (b.dataset.hs !== open) b.style.setProperty("--d", 0); });
      dwell.k = null; if (H.xy) H.xy.textContent = "\u2013";
    });
  }
})();

/* ── hardware rail arrows ─────────────────────────────────────────── */
(function () {
  var rail = document.querySelector("[data-grail]"); if (!rail) return;
  var btns = document.querySelectorAll("[data-g]");
  function step() { var c = rail.querySelector(".gcard"); return c ? (c.getBoundingClientRect().width + 18) * 2 : 600; }
  function sync() { btns[0].disabled = rail.scrollLeft < 8; btns[1].disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8; }
  btns.forEach(function (b) { b.addEventListener("click", function () { rail.scrollBy({ left: step() * +b.getAttribute("data-g") }); }); });
  rail.addEventListener("scroll", sync, { passive: true }); addEventListener("resize", sync); sync();
})();

/* ── project tabs: each tab shows alone, like its own page ─────────
   Without JavaScript every tab stays visible as one long page. */
(function () {
  var panels = [].slice.call(document.querySelectorAll(".tabp"));
  if (!panels.length) return;
  var links = [].slice.call(document.querySelectorAll(".ptabs .secs a"));
  var base = document.title;
  function show(id, move) {
    if (!panels.some(function (p) { return p.id === id; })) id = panels[0].id;
    panels.forEach(function (p) { p.hidden = p.id !== id; });
    links.forEach(function (a) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var cur = panels.filter(function (p) { return p.id === id; })[0];
    document.title = (id === panels[0].id ? "" : cur.getAttribute("data-title") + " · ") + base;
    if (move) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      var h = cur.querySelector("h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
      var on = document.querySelector('.ptabs .secs a[aria-current="page"]'); if (on) { var bar = on.parentNode; if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = Math.max(0, on.offsetLeft - bar.offsetLeft - 24); }
    }
  }
  var ids = panels.map(function (p) { return p.id; });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute("href").slice(1);
    if (ids.indexOf(id) < 0) return;
    e.preventDefault();
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    show(id, true);
  });
  window.addEventListener("popstate", function () { show(location.hash.slice(1), true); });
  window.addEventListener("hashchange", function () { show(location.hash.slice(1), true); requestAnimationFrame(function () { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }); });
  show(location.hash.slice(1), false);
  if (location.hash) { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); window.addEventListener("load", function () { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }); }
})();

/* ── gallery: enlarge a picture, then step through with arrows ── */
(function () {
  var dlg = document.querySelector(".lb");
  if (!dlg || !dlg.showModal) return;
  var img = dlg.querySelector("img"), cap = dlg.querySelector("p");
  var btns = [], cur = 0;
  function open(i) {
    var b = btns[i]; if (!b) return; cur = i;
    var im = b.querySelector("img"), f = b.closest("figure"), c = f && f.querySelector("figcaption");
    img.src = im.currentSrc || im.src; img.alt = im.alt;
    cap.textContent = (c ? c.textContent : "") + (btns.length > 1 ? "  (" + (i + 1) + " of " + btns.length + ")" : "");
    if (!dlg.open) dlg.showModal();
  }
  function step(d) { open((cur + d + btns.length) % btns.length); }
  [].forEach.call(document.querySelectorAll(".gallery"), function (g) {
    [].forEach.call(g.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        btns = [].slice.call(g.querySelectorAll("button"));
        open(btns.indexOf(b));
      });
    });
  });
  dlg.querySelector(".x").addEventListener("click", function () { dlg.close(); });
  dlg.querySelector(".lb-prev").addEventListener("click", function () { step(-1); });
  dlg.querySelector(".lb-next").addEventListener("click", function () { step(1); });
  dlg.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { var b = btns[cur]; if (b) b.focus(); });
})();
