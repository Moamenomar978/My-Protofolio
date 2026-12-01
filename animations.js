/* ===============================================================
   PORTFOLIO MOTION SYSTEM V7 — Moamen Fathy
   GSAP + ScrollTrigger + Lenis (local vendor/ first, CDN fallback,
   vanilla fallback). Works offline via file:// and on mobile.

   Golden rules (why V6 "showed no animations" is fixed here):
   1. Content is NEVER hidden in CSS/HTML. Hidden states are set
      only via gsap.set() AFTER the libs are confirmed loaded.
   2. The preloader has a hard 1200ms cap and is click-skippable;
      the hero intro plays immediately after it.
   3. Every module is wrapped in try/catch — one failure can never
      blank the page.
   4. script.js owns .reveal/.reveal-left/.reveal-right reveals and
      the .stat-num counters. This file never double-hides those:
      reveal-class elements are excluded from GSAP from() tweens,
      and counters here only run if script.js left them at "0".
   5. Motion toggle (#motionToggle): motion is ON by default for
      every visitor (V7.1 — OS prefers-reduced-motion no longer
      disables it; CSS kill-rules are scoped to body.motion-off).
      body.motion-off kills ScrollTriggers/Lenis/canvas and shows
      everything. Preference persists in localStorage
      'motionPrefV71'.
   =============================================================== */
"use strict";

(function () {
  var doc = document, win = window;
  var IS_AR = doc.documentElement.lang === "ar";
  var REDUCED = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var FINE = !!(win.matchMedia && win.matchMedia("(pointer: fine)").matches);
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  function safe(name, fn) { try { fn(); } catch (e) { if (win.console) console.warn("[motion] " + name + ":", e); } }

  /* localStorage can throw (private mode / file:// quirks) → never break the page */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  /* ── 0. MOTION STATE ─────────────────────────────────────────
     V7.1: motion is ON by default for every first visit —
     including when the OS prefers reduced motion (site owner's
     explicit choice). The Motion toggle remains for anyone who
     wants it off. New storage key 'motionPrefV71' so a stale
     'off' saved under the old 'motionPref' key is ignored. */
  var MOTION_KEY = "motionPrefV71";
  var motionOn = (function () {
    var pref = store.get(MOTION_KEY);
    if (pref === "off") return false;
    return true; /* default ON, always */
  })();

  var hasGSAP = false, hasST = false, lenis = null, lenisRaf = null;
  var canvasCtl = null;        /* {start, stop} from the canvas module */
  var heroIntroDone = false;
  var gsapInited = false;

  function reflectMotionState() {
    doc.body.classList.toggle("motion-off", !motionOn);
    doc.body.classList.toggle("motion-on", motionOn);
    doc.documentElement.classList.toggle("motion-off", !motionOn);
    var btn = $("#motionToggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(motionOn));
      var label = IS_AR ? (motionOn ? "الحركة: تشغيل" : "الحركة: إيقاف")
                        : (motionOn ? "Motion: On" : "Motion: Off");
      btn.setAttribute("aria-label", label);
      btn.title = label;
      var lbl = $(".motion-label", btn) || btn.querySelector("span");
      if (lbl) lbl.textContent = label;
      else if (!btn.querySelector("i, svg")) btn.textContent = label;
    }
  }

  function showEverything() {
    /* Reveal anything script.js would reveal, and clear GSAP inline states. */
    $$(".reveal, .reveal-left, .reveal-right").forEach(function (el) {
      el.classList.add("revealed", "done");
    });
    if (hasGSAP) {
      try { win.gsap.set("body *", { clearProps: "opacity,transform,clipPath" }); } catch (e) { /* ignore */ }
    }
    $$(".stat-num[data-target]").forEach(function (el) {
      var target = parseInt(el.dataset.target, 10) || 0;
      var suffix = el.dataset.suffix !== undefined ? el.dataset.suffix : "+";
      el.textContent = target + suffix;
      el.setAttribute("data-counted", "1");
    });
  }

  function applyMotionOff() {
    safe("motion-off", function () {
      if (hasST) win.ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
      if (hasGSAP) win.gsap.globalTimeline.clear();
      if (lenis) { try { lenis.destroy(); } catch (e) { /* ignore */ } lenis = null; }
      if (lenisRaf) { cancelAnimationFrame(lenisRaf); lenisRaf = null; }
      if (canvasCtl) canvasCtl.stop();
      gsapInited = false;
      showEverything();
    });
  }

  function applyMotionOn() {
    safe("motion-on", function () {
      if (canvasCtl) canvasCtl.start();
      if (hasGSAP && !gsapInited) initGsapMotion(false); /* no hero replay on toggle */
      if (hasST) win.ScrollTrigger.refresh();
    });
  }

  function setMotion(on) {
    motionOn = !!on;
    store.set(MOTION_KEY, motionOn ? "on" : "off");
    reflectMotionState();
    if (motionOn) applyMotionOn(); else applyMotionOff();
  }

  reflectMotionState();
  safe("motion-toggle", function () {
    var btn = $("#motionToggle");
    if (btn) btn.addEventListener("click", function () { setMotion(!motionOn); });
  });

  /* ── 1. LIB LOADING: vendor/ (offline) → CDN → vanilla ────── */
  function loadScript(src, timeoutMs) {
    return new Promise(function (resolve) {
      var s = doc.createElement("script"), done = false;
      function fin(ok) { if (!done) { done = true; resolve(ok); } }
      s.src = src;
      s.onload = function () { fin(true); };
      s.onerror = function () { fin(false); };
      doc.head.appendChild(s);
      setTimeout(function () { fin(false); }, timeoutMs || 4000);
    });
  }
  function libsPresent() {
    return typeof win.gsap !== "undefined" && typeof win.ScrollTrigger !== "undefined" && typeof win.Lenis !== "undefined";
  }
  function detectLibs() {
    hasGSAP = typeof win.gsap !== "undefined";
    hasST = hasGSAP && typeof win.ScrollTrigger !== "undefined";
    if (hasST) { try { win.gsap.registerPlugin(win.ScrollTrigger); } catch (e) { /* ignore */ } }
  }
  var CDN = "https://cdn.jsdelivr.net/npm/";
  var libsReady = (function () {
    detectLibs();
    if (libsPresent()) return Promise.resolve();
    /* Local copies first so file:// works fully offline. */
    return loadScript("vendor/gsap.min.js")
      .then(function () { return loadScript("vendor/ScrollTrigger.min.js"); })
      .then(function () { return loadScript("vendor/lenis.min.js"); })
      .then(function () {
        detectLibs();
        if (libsPresent()) return null;
        /* CDN fallback for anything still missing. */
        var chain = Promise.resolve();
        if (typeof win.gsap === "undefined") chain = chain.then(function () { return loadScript(CDN + "gsap@3.12.5/dist/gsap.min.js"); });
        if (typeof win.ScrollTrigger === "undefined") chain = chain.then(function () { return loadScript(CDN + "gsap@3.12.5/dist/ScrollTrigger.min.js"); });
        if (typeof win.Lenis === "undefined") chain = chain.then(function () { return loadScript(CDN + "lenis@1.1.14/dist/lenis.min.js"); });
        return chain;
      })
      .then(function () {
        detectLibs();
        if (!hasGSAP) doc.documentElement.classList.add("no-gsap"); /* CSS baseline animations take over */
      });
  })();

  /* ── 2. PRELOADER (real progress, 1200ms cap, skippable) ──── */
  var preloaderDone = new Promise(function (resolve) {
    safe("preloader", function () {
      var el = $("#preloader");
      if (!el) { doc.body.classList.add("is-loaded"); resolve(); return; }
      var bar = $(".preloader-bar", el), pct = $(".preloader-pct", el);
      var done = false, shown = 0, started = Date.now();
      function render(v) {
        shown = Math.max(shown, Math.min(v, 100));
        if (bar) bar.style.transform = "scaleX(" + shown / 100 + ")";
        if (pct) pct.textContent = Math.round(shown) + "%";
      }
      /* Real progress: readyState milestones + a gentle ease toward 90%. */
      var iv = setInterval(function () {
        var base = doc.readyState === "interactive" ? 65 : doc.readyState === "complete" ? 100 : 30;
        render(Math.max(base, shown + (90 - shown) * 0.18 + 1));
      }, 90);
      function finish() {
        if (done) return; done = true;
        clearInterval(iv); render(100);
        var wait = Math.max(0, 250 - (Date.now() - started));
        setTimeout(function () {
          el.classList.add("preloader-done");
          doc.body.classList.add("is-loaded");
          setTimeout(function () { if (el.parentNode) el.remove(); }, 550);
          resolve();
        }, wait);
      }
      if (doc.readyState === "complete") finish();
      else win.addEventListener("load", finish);
      setTimeout(finish, 1200); /* hard cap — content never waits on this */
      el.addEventListener("click", finish);
      doc.addEventListener("keydown", function (e) { if (e.key === "Escape") finish(); });
      if (!motionOn) finish();
      render(8);
    });
  });

  /* ── 3. HERO CANVAS — amber particles + links, pointer & touch ─ */
  canvasCtl = (function heroCanvas() {
    var ctl = { start: function () {}, stop: function () {} };
    safe("canvas", function () {
      var canvas = $("#heroCanvas");
      if (!canvas) return;
      var ctx = canvas.getContext("2d");
      if (!ctx) return;
      var W = 0, H = 0, pts = [], ptr = { x: -9999, y: -9999 };
      var inView = true, running = false, raf = null;
      var DPR = Math.min(win.devicePixelRatio || 1, 2);
      function colors() {
        var light = doc.body.classList.contains("light-mode");
        return light
          ? { dot: "rgba(168,101,10,", line: "rgba(168,101,10,", steel: "rgba(77,106,143," }
          : { dot: "rgba(240,180,76,", line: "rgba(240,180,76,", steel: "rgba(143,169,201," };
      }
      function resize() {
        var host = canvas.parentElement || canvas;
        var r = host.getBoundingClientRect();
        W = Math.max(r.width, 1); H = Math.max(r.height, 1);
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        canvas.style.width = W + "px"; canvas.style.height = H + "px";
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        var mobile = W < 768;
        var n = Math.floor(W * H / 15000);
        n = mobile ? Math.min(45, Math.max(16, Math.floor(n * 0.45)))
                   : Math.min(95, Math.max(30, n));
        pts = [];
        for (var i = 0; i < n; i++) pts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - .5) * .6, vy: (Math.random() - .5) * .6,
          r: Math.random() * 1.8 + .7, steel: Math.random() < .3,
          ph: Math.random() * 6.283 /* autonomous flow phase (V7.3) */
        });
      }
      var frameNo = 0;
      function step(now) {
        if (!running) { raf = null; return; }
        var t = now || performance.now();
        var c = colors();
        ctx.clearRect(0, 0, W, H);
        var i, j, p, q, dx, dy, d;
        for (i = 0; i < pts.length; i++) {
          p = pts[i];
          /* V7.3 autonomous flow: a gentle perpetual drift field keeps
             every particle moving forever with ZERO mouse input.
             Pointer attraction below is only an extra on top. */
          p.vx += Math.cos(t * 0.00035 + p.ph) * 0.0045;
          p.vy += Math.sin(t * 0.00042 + p.ph * 1.7) * 0.0045;
          dx = ptr.x - p.x; dy = ptr.y - p.y; d = Math.hypot(dx, dy);
          if (d < 170 && d > 0.1) { p.vx += (dx / d) * .014; p.vy += (dy / d) * .014; }
          p.vx *= .995; p.vy *= .995;
          /* Never let a particle stall: enforce a minimum drift speed. */
          var sp = Math.hypot(p.vx, p.vy);
          if (sp < 0.14) {
            if (sp < 0.001) { p.vx = Math.cos(p.ph) * 0.14; p.vy = Math.sin(p.ph) * 0.14; }
            else { p.vx = p.vx / sp * 0.14; p.vy = p.vy / sp * 0.14; }
          } else if (sp > 1.6) { p.vx = p.vx / sp * 1.6; p.vy = p.vy / sp * 1.6; }
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
          p.x = Math.max(0, Math.min(W, p.x)); p.y = Math.max(0, Math.min(H, p.y));
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
          ctx.fillStyle = (p.steel ? c.steel : c.dot) + ".6)"; ctx.fill();
        }
        for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
          p = pts[i]; q = pts[j];
          dx = p.x - q.x; dy = p.y - q.y; d = dx * dx + dy * dy;
          if (d < 14400) {
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = c.line + (0.18 * (1 - d / 14400)) + ")"; ctx.lineWidth = 1; ctx.stroke();
          }
        }
        /* Verification hook: lets tests confirm autonomous motion. */
        frameNo++;
        win.__heroParticles = {
          frame: frameNo, count: pts.length,
          sample: pts.slice(0, 3).map(function (p) { return { x: +p.x.toFixed(2), y: +p.y.toFixed(2) }; })
        };
        raf = requestAnimationFrame(step);
      }
      function start() {
        if (!motionOn || !inView || doc.hidden) return;
        if (!running) { running = true; if (!raf) raf = requestAnimationFrame(step); }
      }
      function stop() { running = false; if (raf) { cancelAnimationFrame(raf); raf = null; } ctx.clearRect(0, 0, W, H); }
      ctl.start = start; ctl.stop = stop;

      resize();
      var host = canvas.parentElement || canvas;
      function setPtr(cx, cy) { var r = canvas.getBoundingClientRect(); ptr.x = cx - r.left; ptr.y = cy - r.top; }
      host.addEventListener("pointermove", function (e) { setPtr(e.clientX, e.clientY); }, { passive: true });
      host.addEventListener("touchmove", function (e) {
        if (e.touches && e.touches[0]) setPtr(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      host.addEventListener("pointerleave", function () { ptr.x = ptr.y = -9999; });
      host.addEventListener("touchend", function () { ptr.x = ptr.y = -9999; }, { passive: true });
      win.addEventListener("resize", resize, { passive: true });
      if ("IntersectionObserver" in win) new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView) start(); else stop();
      }).observe(canvas);
      doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); else start(); });
      start();
    });
    return ctl;
  })();

  /* ── 4. ROLE ROTATOR ─────────────────────────────────────────
     NOTE: script.js initRoles() handles case-study .role-tab panels,
     NOT this hero text — no conflict. data-rotator guards re-init. */
  safe("role-rotator", function () {
    var el = $(".role-rotator-text");
    if (!el || el.dataset.rotator) return;
    el.dataset.rotator = "1";
    var roles = IS_AR
      ? ["صفحات هبوط تحوّل الزوّار لعملاء", "مواقع شركات سريعة ومتجاوبة", "تطبيقات ويب بـ Angular", "أنظمة كاشير وحجوزات تعمل أوفلاين"]
      : ["Landing pages that convert", "Fast, responsive business websites", "Angular web applications", "Offline POS & booking systems"];
    var i = 0;
    el.textContent = roles[0];
    setInterval(function () {
      if (doc.hidden || !motionOn) return;
      el.classList.add("role-out");
      setTimeout(function () {
        i = (i + 1) % roles.length;
        el.textContent = roles[i];
        el.classList.remove("role-out");
        el.classList.add("role-in");
        setTimeout(function () { el.classList.remove("role-in"); }, 450);
      }, 320);
    }, 2800);
  });

  /* ── 5. STAT COUNTERS (fallback only) ────────────────────────
     script.js runStats() owns .stat-num counting. We only step in
     if, 2s after load, an element is still at "0" (e.g. script.js
     missing or the stat never entered its scroll check). */
  function countUp(el) {
    if (!el || el.getAttribute("data-counted")) return;
    el.setAttribute("data-counted", "1");
    var target = parseInt(el.dataset.target, 10) || 0;
    var suffix = el.dataset.suffix !== undefined ? el.dataset.suffix : "+";
    if (!motionOn) { el.textContent = target + suffix; return; }
    var start = performance.now(), dur = 1200;
    (function tick(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }
  function countStuckStats() {
    $$(".stat-num[data-target]").forEach(function (el) {
      if (/^0(\D|$)/.test(el.textContent.trim())) countUp(el);
    });
  }
  setTimeout(function () { safe("counters-fallback", countStuckStats); }, 2000);

  /* ── 6. LENIS SMOOTH SCROLL (+ anchors) ────────────────────── */
  function initSmoothScroll() {
    if (!motionOn || typeof win.Lenis === "undefined" || lenis) return;
    safe("lenis", function () {
      lenis = new win.Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
      if (hasST) {
        lenis.on("scroll", win.ScrollTrigger.update);
        win.gsap.ticker.add(function (t) { if (lenis) lenis.raf(t * 1000); });
        win.gsap.ticker.lagSmoothing(0);
      } else {
        (function raf(t) { if (!lenis) { lenisRaf = null; return; } lenis.raf(t); lenisRaf = requestAnimationFrame(raf); })(performance.now());
      }
    });
    if (!lenis) return;
    $$('a[href^="#"]').forEach(function (a) {
      if (a.dataset.lenisBound) return;
      a.dataset.lenisBound = "1";
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (!id || id.length < 2) return;
        var target = null;
        try { target = $(id); } catch (err) { target = null; }
        if (!target) return;
        e.preventDefault();
        if (lenis && motionOn) lenis.scrollTo(target, { offset: -76, duration: 1.1 });
        else target.scrollIntoView({ behavior: motionOn ? "smooth" : "auto" });
        try { history.replaceState(null, "", id); } catch (err) { /* file:// may block */ }
      });
    });
  }

  /* ── 7. TITLE SPLITTING (V7 .v7-word → .v7-char; V6 safe) ──
     Arabic is cursive — splitting into chars breaks letter joins,
     so Arabic words animate as whole words. script.js already
     split .hero-title into .w spans; we never re-split those. */
  function splitGiantTitle() {
    var h1 = $("h1.v7-giant") || $(".v7-giant");
    if (!h1 || h1.dataset.charSplit) return [];
    h1.dataset.charSplit = "1";
    if (!h1.getAttribute("aria-label")) {
      h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    }
    var units = [];
    $$(".v7-word", h1).forEach(function (word) {
      var text = word.textContent;
      var isArabic = /[\u0600-\u06FF]/.test(text);
      if (isArabic || IS_AR) { word.setAttribute("aria-hidden", "true"); units.push(word); return; }
      word.textContent = "";
      word.setAttribute("aria-hidden", "true");
      text.split("").forEach(function (ch) {
        var s = doc.createElement("span");
        s.className = "v7-char";
        s.textContent = ch === " " ? "\u00A0" : ch;
        word.appendChild(s);
        units.push(s);
      });
    });
    return units;
  }

  /* ── 8. GSAP CHOREOGRAPHY ──────────────────────────────────── */
  function notRevealed(els) {
    /* Exclude elements script.js reveal owns — never double-hide. */
    return els.filter(function (el) {
      return !el.classList.contains("reveal") && !el.classList.contains("reveal-left") && !el.classList.contains("reveal-right");
    });
  }

  function heroIntro(gsap) {
    if (heroIntroDone) return;
    heroIntroDone = true;
    safe("hero-intro", function () {
      var chars = splitGiantTitle();
      var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      var mesh = $(".v7-hero-mesh");
      if (mesh) tl.from(mesh, { opacity: 0, scale: 1.12, duration: 1.1 }, 0);
      if (chars.length) {
        tl.from(chars, { yPercent: 110, opacity: 0, rotate: 3, duration: .8, stagger: .035 }, .1);
      } else {
        var wSpans = $$(".hero-title .w > span"); /* script.js V6 word split */
        if (wSpans.length) {
          tl.from(wSpans, { yPercent: 100, duration: .7, stagger: .06 }, .15);
        } else {
          var t = $(".hero-title, h1.v7-giant, .cs-hero h1, .page-hero h1, .cv-hero-name");
          if (t) tl.from(t, { y: 34, opacity: 0, duration: .85 }, .1);
        }
      }
      var seq = [
        [".hero-greeting", 0.05], [".role-rotator", 0.4], [".hero-desc", 0.5],
        [".hero-btns", 0.62], [".hero-trust", 0.78], [".profile-card", 0.35],
        [".hero-stats", 0.75], [".proof-strip", 0.9], [".marquee", 0.95]
      ];
      seq.forEach(function (pair) {
        var el = $(pair[0]);
        if (el) tl.from(el, { y: 26, opacity: 0, duration: .7 }, pair[1]);
      });
      var statItems = $$(".hero-stats .stat-item, .stat-item");
      if (statItems.length) tl.from(statItems, { y: 16, opacity: 0, duration: .5, stagger: .08 }, .8);
      /* Counters: script.js normally beats us to it; countStuckStats() covers the rest. */
      tl.add(function () { safe("intro-counters", countStuckStats); }, .85);
    });
  }

  function initGsapMotion(withIntro) {
    if (!hasGSAP || !motionOn || gsapInited) return;
    gsapInited = true;
    var gsap = win.gsap;
    safe("lenis-init", initSmoothScroll);
    if (withIntro) heroIntro(gsap);
    if (!hasST) return;
    var ST = win.ScrollTrigger;

    /* Section heads — slide/fade (skips .reveal-owned heads). */
    safe("st-heads", function () {
      notRevealed($$(".section-head, .section-title, .v7-section-head")).forEach(function (t) {
        gsap.from(t, {
          y: 36, opacity: 0, duration: .8, ease: "power3.out",
          scrollTrigger: { trigger: t, start: "top 88%", once: true }
        });
      });
    });

    /* Bento tiles — stagger scale-in (skips .reveal-owned tiles). */
    safe("st-bento", function () {
      var tiles = notRevealed($$(".bento-tile"));
      if (!tiles.length) return;
      gsap.from(tiles, {
        y: 40, opacity: 0, scale: .94, duration: .75, ease: "power3.out", stagger: .09,
        scrollTrigger: { trigger: $(".bento-grid") || tiles[0], start: "top 85%", once: true }
      });
    });

    /* V6 staggered groups (kept for non-V7 pages). */
    safe("st-groups", function () {
      [".svc-grid", ".cm-grid", ".cs-highlights", ".safety", ".services-grid"].forEach(function (sel) {
        var grid = $(sel); if (!grid) return;
        var kids = notRevealed(Array.prototype.slice.call(grid.children));
        if (!kids.length) return;
        gsap.from(kids, {
          y: 28, opacity: 0, duration: .7, ease: "power3.out", stagger: .08,
          scrollTrigger: { trigger: grid, start: "top 85%", once: true }
        });
      });
    });

    /* Project image parallax — vertical layout only (pinned h-scroll
       handles its own motion; parallax there would fight the pin). */
    safe("st-parallax", function () {
      var pinned = win.matchMedia("(min-width: 1024px)").matches && $(".v7-hscroll-wrap") && !$(".v72-work");
      $$(".project-img img").forEach(function (img) {
        if (pinned && img.closest && img.closest(".v7-hscroll-track")) return;
        gsap.fromTo(img, { yPercent: -7 }, {
          yPercent: 7, ease: "none",
          scrollTrigger: { trigger: img.closest(".project-img") || img, start: "top bottom", end: "bottom top", scrub: true }
        });
      });
      var pc = $(".profile-card img");
      if (pc) gsap.to(pc, {
        yPercent: 7, ease: "none",
        scrollTrigger: { trigger: "#home", start: "top top", end: "bottom top", scrub: true }
      });
    });

    /* Process progress line — scaleY scrub across .steps. */
    safe("st-process", function () {
      var line = $(".v7-progress-line");
      var steps = $(".steps") || $("#process");
      if (line && steps) {
        gsap.fromTo(line, { scaleY: 0 }, {
          scaleY: 1, ease: "none", transformOrigin: "top center",
          scrollTrigger: { trigger: steps, start: "top 75%", end: "bottom 45%", scrub: .5 }
        });
      }
      /* V6 fallback: steps light up one by one on desktop. */
      var stepEls = $$("#process .step");
      if (!line && stepEls.length) {
        ST.matchMedia({
          "(min-width: 900px)": function () {
            var sec = $("#process");
            gsap.set(stepEls, { opacity: .3, y: 16 });
            var ptl = gsap.timeline({ scrollTrigger: { trigger: sec, start: "top 70%", end: "bottom 45%", scrub: .5 } });
            stepEls.forEach(function (s) { ptl.to(s, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }); });
          }
        });
      }
    });

    /* Stats below the fold — only counts if script.js hasn't. */
    safe("st-stats", function () {
      $$(".stat-num[data-target]").forEach(function (el) {
        ST.create({
          trigger: el, start: "top 90%", once: true,
          onEnter: function () {
            setTimeout(function () {
              if (/^0(\D|$)/.test(el.textContent.trim())) countUp(el);
            }, 300);
          }
        });
      });
    });

    /* Marquee scroll-velocity feed (V7.1 kinetic marquee): the
       rAF loop in §9 reads window.__mqVel when fresh; otherwise it
       computes velocity from scroll deltas (mobile/touch safe). */
    safe("st-marquee-velocity", function () {
      ST.create({
        onUpdate: function (self) {
          win.__mqVel = self.getVelocity();
          win.__mqVelAt = Date.now();
        }
      });
    });

    /* Horizontal projects — pinned on ≥1024px, vertical otherwise.
       V7.2: editorial Work layout (.v72-editorial) replaces the pin
       with a vertical showcase — skip the horizontal pin there. */
    safe("st-hscroll", function () {
      var wrap = $(".v7-hscroll-wrap"), track = $(".v7-hscroll-track");
      if (!wrap || !track || track.classList.contains("v72-editorial")) return;
      var mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", function () {
        var dist = function () { return track.scrollWidth - wrap.clientWidth; };
        if (dist() <= 0) return; /* nothing to scroll — skip the pin */
        var tween = gsap.to(track, {
          x: function () { return -dist(); },
          ease: "none",
          scrollTrigger: {
            trigger: wrap, start: "top top",
            end: function () { return "+=" + dist(); },
            scrub: 1, pin: true, anticipatePin: 1, invalidateOnRefresh: true
          }
        });
        return function () { if (tween.scrollTrigger) tween.scrollTrigger.kill(); tween.kill(); gsap.set(track, { x: 0 }); };
      });
    });

    /* Filter clicks change layout (script.js toggles display:none)
       → refresh triggers once the new layout settles. */
    safe("st-filter-refresh", function () {
      $$(".filter-btn").forEach(function (b) {
        b.addEventListener("click", function () { setTimeout(function () { ST.refresh(); }, 350); });
      });
      win.addEventListener("load", function () { ST.refresh(); });
    });
  }

  /* ── 9. MICRO-INTERACTIONS ─────────────────────────────────── */

  /* Magnetic CTAs (desktop, fine pointer). */
  safe("magnetic", function () {
    if (!FINE) return;
    $$(".btn-primary, .nav-cta, .btn-whatsapp, .btn-outline").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        if (!motionOn) return;
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * .18;
        var y = (e.clientY - r.top - r.height / 2) * .28;
        btn.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });
  });

  /* Card tilt (max 6°) + spotlight vars --mx/--my (CSS consumes them).
     Works with or without GSAP — part of the vanilla fallback too. */
  safe("tilt-spotlight", function () {
    var cards = $$(".project-card, .bento-tile, .svc, .service-card, .cm-card, .step, .review");
    cards.forEach(function (card) {
      card.classList.add("tilt-card");
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        if (FINE && motionOn) {
          card.style.transform = "perspective(900px) rotateX(" + ((.5 - py) * 6).toFixed(2) +
            "deg) rotateY(" + ((px - .5) * 6).toFixed(2) + "deg) translateY(-4px)";
        }
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  });

  /* Custom cursor with context labels. */
  safe("cursor", function () {
    if (!FINE) return;
    var dot = $("#cursorDot"), ring = $("#cursorRing");
    if (!dot || !ring) return;
    var label = $(".cursor-label", ring);
    doc.documentElement.classList.add("has-cursor");
    var mx = -100, my = -100, rx = -100, ry = -100;
    doc.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    (function loop() {
      rx += (mx - rx) * .16; ry += (my - ry) * .16;
      dot.style.transform = "translate(" + mx + "px," + my + "px) translate(-50%,-50%)";
      ring.style.transform = "translate(" + rx + "px," + ry + "px) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();
    function bind(sel, cls, text) {
      $$(sel).forEach(function (el) {
        el.addEventListener("pointerenter", function () {
          if (!motionOn) return;
          ring.classList.add(cls);
          if (label && text) label.textContent = text;
        });
        el.addEventListener("pointerleave", function () { ring.classList.remove(cls); });
      });
    }
    bind("a, button, summary, .filter-btn, .role-tab", "cursor-hover");
    bind(".project-img", "cursor-label-on", IS_AR ? "عرض" : "View");
    bind(".profile-card", "cursor-label-on", IS_AR ? "أهلاً" : "Hello");
    doc.addEventListener("pointerdown", function () { ring.classList.add("cursor-down"); });
    doc.addEventListener("pointerup", function () { ring.classList.remove("cursor-down"); });
  });

  /* Page-transition overlay for internal .html links only. */
  safe("page-transitions", function () {
    var overlay = $("#pageOverlay");
    if (!overlay) return;
    requestAnimationFrame(function () { overlay.classList.add("overlay-out"); });
    win.addEventListener("pageshow", function (e) { if (e.persisted) overlay.classList.add("overlay-out"); });
    doc.addEventListener("click", function (e) {
      if (!motionOn) return;
      var a = e.target.closest ? e.target.closest("a[href]") : null;
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target === "_blank" || a.hasAttribute("download")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|https?:\/\/)/i.test(href)) return;
      if (!/\.html($|[?#])/.test(href)) return;
      e.preventDefault();
      overlay.classList.remove("overlay-out");
      overlay.classList.add("overlay-in");
      setTimeout(function () { win.location.href = href; }, 340);
    });
  });

  /* Theme button: scale pulse + expanding ripple (decorative). */
  safe("theme-ripple", function () {
    var btn = $("#themeBtn");
    if (!btn || !btn.animate) return;
    btn.addEventListener("click", function () {
      if (!motionOn) return;
      btn.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }],
        { duration: 320, easing: "cubic-bezier(.23,1,.32,1)" }
      );
      var r = btn.getBoundingClientRect();
      var ripple = doc.createElement("span");
      ripple.className = "theme-ripple";
      var size = Math.max(win.innerWidth, win.innerHeight) * 2.2;
      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = (r.left + r.width / 2 - size / 2) + "px";
      ripple.style.top = (r.top + r.height / 2 - size / 2) + "px";
      ripple.style.background = doc.body.classList.contains("light-mode") ? "#f7f5f1" : "#0b1118";
      doc.body.appendChild(ripple);
      var anim = ripple.animate(
        [{ transform: "scale(0)", opacity: .55 }, { transform: "scale(1)", opacity: 0 }],
        { duration: 650, easing: "cubic-bezier(.23,1,.32,1)" }
      );
      anim.onfinish = function () { ripple.remove(); };
    });
  });

  /* Kinetic marquee (V7.1): the skills strip under the hero reacts
     to scrolling — speed grows with scroll velocity and direction
     flips when you scroll up, then lerps smoothly back to base
     speed. Driven via the Web Animations API playbackRate on the
     existing CSS keyframe loop (so LTR/RTL wrapping stays in CSS),
     with an animationDuration fallback. Items skew slightly with
     velocity via the --mq-skew CSS var. Velocity comes from
     ScrollTrigger when available, else from scroll deltas
     (works for touch scrolling too). Hover pauses. */
  safe("kinetic-marquee", function () {
    var marquee = $(".marquee"), track = $(".marquee-track");
    if (!marquee || !track) return;
    var hover = false;
    function getAnim() {
      try { var a = track.getAnimations(); return (a && a.length) ? a[0] : null; }
      catch (e) { return null; }
    }
    /* V7.3 bulletproof hover-freeze: pause the WAAPI animation outright
       (instant freeze, no lerp-down drift) and flag hover so the rAF
       loop below never touches playbackRate while frozen. On leave,
       play() resumes from the exact frozen frame — no jump — and the
       velocity logic eases back in from base speed. */
    function freezeMarquee() {
      hover = true;
      if (win.__kineticMarquee) win.__kineticMarquee.hover = true;
      var a = getAnim();
      if (a) { try { a.pause(); } catch (e) { /* ignore */ } }
      track.style.animationPlayState = "paused";
    }
    function resumeMarquee() {
      hover = false;
      if (win.__kineticMarquee) win.__kineticMarquee.hover = false;
      var a = getAnim();
      if (a) { try { a.play(); } catch (e) { /* ignore */ } }
      track.style.animationPlayState = "";
      rate = 1; /* resume at base speed; velocity lerps from there */
    }
    marquee.addEventListener("pointerenter", freezeMarquee);
    marquee.addEventListener("mouseenter", freezeMarquee);
    marquee.addEventListener("pointerleave", resumeMarquee);
    marquee.addEventListener("mouseleave", resumeMarquee);
    var rate = 1, skew = 0, lastY = win.scrollY, lastT = performance.now();
    win.__kineticMarquee = { rate: 1, skew: 0, velocity: 0 };
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(.05, ((now - lastT) / 1000) || .016); lastT = now;
      var y = win.scrollY, vel;
      if (win.__mqVelAt && (Date.now() - win.__mqVelAt) < 120) vel = win.__mqVel || 0;
      else vel = dt > 0 ? (y - lastY) / dt : 0;
      lastY = y;
      var anim = getAnim();
      if (!motionOn) {
        rate = 1; skew = 0;
        track.style.setProperty("--mq-skew", "0deg");
        if (anim) { try { if (anim.playState === "paused") anim.play(); if (anim.playbackRate !== 1) anim.playbackRate = 1; } catch (e) { /* ignore */ } }
        win.__kineticMarquee.rate = 1; win.__kineticMarquee.skew = 0; win.__kineticMarquee.velocity = 0;
        return;
      }
      if (hover) {
        /* Frozen by hover (V7.3): keep the animation paused and do NOT
           touch playbackRate — just ease the skew back to flat. */
        if (anim && anim.playState !== "paused") { try { anim.pause(); } catch (e) { /* ignore */ } }
        skew += (0 - skew) * Math.min(1, dt * 5);
        if (Math.abs(skew) < .01) skew = 0;
        track.style.setProperty("--mq-skew", skew.toFixed(2) + "deg");
        win.__kineticMarquee.rate = 0;
        win.__kineticMarquee.skew = skew;
        win.__kineticMarquee.velocity = vel;
        return;
      }
      var target;
      if (Math.abs(vel) > 40) target = (vel > 0 ? 1 : -1) * (1 + Math.min(3, Math.abs(vel) / 900));
      else target = 1;
      /* Lerp back to base speed; snap faster when reversing direction. */
      rate += (target - rate) * Math.min(1, dt * ((target * rate < 0) ? 7 : 4));
      if (anim) { try { anim.playbackRate = rate; } catch (e) { /* ignore */ } }
      else track.style.animationDuration = (30 / Math.max(.2, Math.abs(rate))).toFixed(2) + "s";
      var targetSkew = Math.max(-6, Math.min(6, vel / -220));
      skew += (targetSkew - skew) * Math.min(1, dt * 5);
      if (Math.abs(skew) < .01) skew = 0;
      track.style.setProperty("--mq-skew", skew.toFixed(2) + "deg");
      win.__kineticMarquee.rate = rate;
      win.__kineticMarquee.skew = skew;
      win.__kineticMarquee.velocity = vel;
    }
    requestAnimationFrame(frame);
  });

  /* ── 10. BOOT ────────────────────────────────────────────────
     Hero intro only if libs arrive promptly after the preloader —
     if GSAP is late, content is already visible and we skip the
     intro rather than flash-hide what the user already saw. */
  var bootStarted = Date.now();
  Promise.all([libsReady, preloaderDone]).then(function () {
    safe("boot", function () {
      if (!motionOn) { applyMotionOff(); return; }
      if (hasGSAP) {
        var waited = Date.now() - bootStarted;
        initGsapMotion(waited < 2500);
      } else {
        /* Vanilla fallback: canvas + counters + spotlight + CSS marquee
           are already running; nothing was ever hidden. */
        safe("vanilla-fallback", function () {
          doc.documentElement.classList.add("no-gsap");
          initSmoothScroll(); /* no-op without Lenis; anchors stay native */
        });
      }
    });
  });

  /* Last-resort safety: whatever happened above, after 3.5s make
     sure no hero element is stuck invisible. */
  setTimeout(function () {
    safe("safety-net", function () {
      if (!motionOn) showEverything();
    });
  }, 3500);
})();
