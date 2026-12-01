# CHANGELOG — Portfolio

## V7.4 — Hero Fit for 1366×768 (2026-11-27)

Owner compared old vs new hero screenshots: the new title was 4 huge
lines with CTAs cut off on a 1366×768 screen. V7.3 had been verified
at 1440×900 only. This release restores the old proportions:

- Hero title: `clamp(2.4rem, 5.5vw, 4.75rem)` → **`clamp(2.2rem, 4.2vw,
  3.75rem)`** — 57px / 3 balanced lines at 1366px, 60px / 3 lines at
  1440px. Arabic hero capped at 3.25rem / 1.4 line-height.
- Hero frame tightened: padding 120/72px → **108/52px**, column gap
  72 → 56px, smaller margins down the left column (badge 16, title 14,
  rotator 12, desc 22, buttons 18, proof 18), cutout max-height
  560 → **440px**, compact stat cards. Section titles `--v7-fs-h2`
  2.5rem → **2.25rem max** so headings stop dominating content.
- Verified (headless Chrome, bounding boxes): at **1366×768** the
  entire hero fits without scrolling — CTAs bottom 572px, stats 690px,
  proof strip 719px of 768 (EN); AR stats 692px. At 1440×900 proof
  bottom 788px of 900. Mobile 390×844: badge + title + rotator +
  description + CTAs visible in first screen (CTAs bottom 636px).
  Zero JS errors, zero horizontal overflow, animations still ON by
  default, marquee still kinetic. Screenshots in `v74-screenshots/`.

## V7.3 — Balanced Typography, Transparent Portrait, Single CSS File (2026-11-27)

Owner feedback on V7.2: "the font feels too big — the content isn't
very visible; can we make the portrait's background transparent?" Plus
three follow-ups: merge the two CSS files into one, freeze the marquee
on hover, and make hero motion run continuously without hovering.

### Typography scaled down so content fits above the fold
- `--v7-fs-giant` 7rem → **4.75rem max** (`clamp(2.4rem, 5.5vw, 4.75rem)`),
  `--v7-fs-display` 4.25rem → **3.25rem**, `--v7-fs-h2` 3.25rem →
  **2.5rem**; hero title line-height 1.08, max-width 14em; flagship
  project title 2.7rem → 2.25rem; mobile hero 3.4rem → **2.6rem**
  (≤640px) / 2.4rem (≤420px). Arabic hero capped at 4rem with 1.35
  line-height. Also fixed a V7.2 polish rule that re-inflated the hero
  title to 5.4rem. Hero vertical rhythm tightened (padding, margins).
- Verified at 1440×900: badge + title + rotator + description + both
  CTAs + trust row + portrait all visible without scrolling; at
  390×844: title + description + CTAs visible in the first screen.

### Transparent portrait cutout
- Background removed from the original high-res portrait
  (887×1182) with **rembg `u2net_human_seg` + alpha matting**, trimmed
  to the subject (887×1072). New files: `protofolio-cutout.webp`
  (48 KB, used on the site) and `protofolio-cutout.png` (797 KB,
  master). Original `protofolio.webp` kept untouched as fallback.
- Hero: the boxed photo card is replaced by a **floating cutout**
  over a soft radial glow with a drop shadow; name/role is now a
  floating glass chip. Works on dark and light themes. Bento tile
  uses the same cutout on a gradient backdrop. Cutout edges inspected
  on dark/magenta/light backgrounds — clean, no halo.

### Single merged stylesheet
- `style.css` + `v7.css` merged into **one `style.css`** (Part 1 =
  former style.css, Part 2 = former v7.css appended in the original
  cascade order). All 9 pages now link only `style.css`; `v7.css`
  removed from the package. Backups of both originals in
  `v72-backup/`. Rendering verified unchanged (screenshots, zero
  overflow/errors on all 9 pages).

### Marquee hover-freeze (bulletproof)
- Hovering the strip under the hero now **freezes it instantly**:
  JS calls `animation.pause()` and flags hover so the velocity loop
  never overrides it; leaving resumes with `animation.play()` from
  the exact frame (no jump), easing back from base speed. CSS
  `animation-play-state: paused` on hover kept as fallback.
  Verified: transform identical across 600 ms while hovered, moving
  again after leave (EN + AR).

### Hero motion runs continuously — no hover needed
- Audit found the canvas particles' velocity decayed ~1.5%/frame and
  only the pointer re-energised them, so they stalled without mouse
  movement. Fixed: a perpetual autonomous flow field (per-particle
  phase) + minimum drift speed + speed cap — particles now move
  forever with zero input; pointer attraction remains as an extra.
- Already-autonomous and re-verified: gradient mesh (CSS loop),
  role rotator (2.8 s timer), availability pulse, portrait float,
  scroll-indicator dot, stat counters on load.
- Verified with no mouse movement: particle positions differ 1 s
  apart, mesh background-position/transform changes, role text
  cycles. (Marquee hover-pause above is intentional and unchanged.)

## V7.2 — Layout Upgrade: Editorial Work Showcase (2026-11-27)

Owner feedback on V7.1: everything beautiful, but the layout itself
could be better — especially the Work section. All V7.1 motion
(animations ON by default, kinetic marquee, Motion toggle, local
GSAP/Lenis) preserved; this release is layout only.

### Work section redesigned (EN + AR)
- Replaced the pinned horizontal-scroll track with a **vertical
  editorial showcase** (max-width 1240px, 88px rhythm) — more readable,
  no pin fighting the scroll. `animations.js`: `st-hscroll` now skips
  `.v72-editorial` tracks; project-image parallax re-enabled for the
  vertical layout.
- **Cafe Manager flagship** is now a full-width cinematic feature
  panel: 460px hero image, giant title, Problem / My role / Result in
  three clean columns with accent rules, "Read the case study" as an
  outline pill and "Open live" as a filled gradient pill.
- **Remaining 6 projects**: alternating large rows (image left/right),
  framed 16:10 screenshots (no more harsh portrait cropping), ghost
  outline index numbers 01–06 (CSS counters — they renumber
  automatically when a filter is active), case-meta as hairline rows
  with small-caps labels, "Open live" pill buttons.
- **Sticky glass filter bar** on desktop: "Selected work" label +
  filter pills stick under the nav while scrolling the projects
  (grid `grid-row: 1 / -1` + `position: sticky`, RTL-safe).
- "Your project could be next" CTA is now a full-width centered
  finale panel at the end of the showcase.
- Mobile: single column, full-width 240px images, stacked case-meta,
  smaller ghost numbers, no overflow.

### Site-wide layout polish
- Anchored sections get `scroll-margin-top: 92px` so titles never hide
  under the fixed nav; section-head rhythm unified (64px).
- Bento grid: gap 20px, rows min 190px, tile padding 32px.
- Footer padding 44px for breathing room.

### Verification (headless Chrome, file://)
- 9/9 pages load, **zero JS errors**, **zero horizontal overflow**
  (1440px, 1200px, 390px), Motion:On by default, marquee moving.
- Filters: landing → 2, ecommerce → 3, webapp → 2, all → 8 cards.
- Every project card reveals (opacity 1) when scrolled to, EN + AR +
  mobile; sticky filter bar measured stuck at top:96px on desktop.
- Screenshots in `~/workspace/portfolio/v72-screenshots/`.
  V7.1 files backed up in `~/workspace/portfolio/v71-backup/`.

## V7.1 — Motion ON by default + Kinetic Marquee (2026-11-27)

Fixes two owner complaints on V7: (1) animations must be ON by default —
the visitor should never have to turn them on; (2) the skills strip
under the hero needed kinetic motion effects.

### Complaint 1 — animations always ON by default
- `animations.js`: `motionOn` now defaults to **true for every first
  visit**, regardless of the OS `prefers-reduced-motion` setting
  (owner's explicit choice). Preference persists under a **new**
  localStorage key `motionPrefV71`, so a stale `off` saved by V7
  under the old `motionPref` key no longer disables animations.
- `animations.js`: the Motion toggle button label now shows the full
  state text — **"Motion: On" / "الحركة: تشغيل"** on first load
  (previously only the icon/aria changed).
- `script.js`: its internal `REDUCED` flag no longer reads the OS
  media query; it now means only "visitor explicitly turned motion
  off" (`motionPrefV71 === "off"`), so title splitting, reveals and
  counters animate by default too.
- `style.css` + `v7.css`: every `@media (prefers-reduced-motion:
  reduce)` kill-rule (global animation kill, marquee/canvas/preloader
  `display:none`, visibility safety net) was re-scoped to
  `body.motion-off` (and `html.motion-off` for cursor rules). The
  Motion toggle still fully stops all animation; with Motion:On,
  full animation shows even on reduced-motion systems.

### Complaint 2 — kinetic marquee under the hero
- `animations.js` §9 (replaces the old duration-boost + GSAP skew):
  a rAF loop drives the existing CSS marquee loop via the Web
  Animations API `playbackRate` — speed grows with scroll velocity
  (up to ~4×), **direction flips when scrolling up** (negative
  rate), and lerps smoothly back to base speed (faster snap when
  reversing). Velocity comes from ScrollTrigger `onUpdate`
  (`getVelocity()`) when GSAP is present, else from scroll deltas —
  touch scrolling included. `animationDuration` fallback if WAAPI
  is unavailable. Hover pauses (rate → 0, plus existing CSS pause).
- Items skew slightly with velocity via the `--mq-skew` CSS var
  (clamped ±6°, lerped back to 0).
- `v7.css` (new V7.1 block): animated gradient-text shine sweep on
  marquee items (staggered), star icons rotate/pulse gently,
  hover highlights the item (accent gradient + slight scale).
  RTL-safe (logical properties; direction handled by the existing
  RTL keyframes), no horizontal overflow, light-theme variants.

### Verification (headless Chrome, screenshots in `../v71-screenshots/`)
- Fresh profile with `prefers-reduced-motion` emulated ON **and** a
  stale old-key `motionPref=off`: body is `motion-on`, toggle reads
  "Motion: On", 54 hero chars animated (opacity 1), hero canvas
  visible, marquee transform moving.
- Scroll reaction sampled live: rate up to **+1.58** scrolling down,
  **−0.78** scrolling up (direction flipped), skew up to ~3.4°,
  rate returns to ~1 at idle.
- Toggle: Off → `motion-off`, marquee `animation-name: none`,
  stored `off`; On → animations resume, stored `on`.
- Mobile 390px: zero horizontal overflow, marquee moving, hero and
  strip render correctly. AR page (RTL): motion on, marquee moving,
  zero overflow. Zero JS page errors everywhere.
- V7 files backed up in `../v7-backup/` before editing.

---

# CHANGELOG — Portfolio V6 (Professional Motion Upgrade)

Date: 2026-11-27
Based on: deep-research report `professional-portfolio-research-20261127-1152`
(§4 trends, §6 mistakes, §7 recommendations) + a dedicated professional-animations focus.

The original site is backed up untouched in `../original-backup/`.
All existing content, branding ("Ink & Amber"), bilingual EN/AR parity and the
contact-form behaviour (EmailJS → WhatsApp fallback) are preserved.

---

## 1. Professional animations (new file: `animations.js`)

Libraries load from CDN (jsDelivr) with **local fallback copies** in `vendor/`
(GSAP 3.12.5, ScrollTrigger 3.12.5, Lenis 1.1.14). If both fail, the site
still works exactly as before — no content is ever hidden without JS.

| Effect | Where | Notes |
|---|---|---|
| Preloader with real progress % | All pages | Completes on `window.load`, hard-capped ≈1.4s, click/Esc skips, CSS-only failsafe hides it even if JS never runs |
| Cinematic hero canvas | `index.html`, `index-ar.html` (`#home`) | Constellation particle mesh in amber/steel that reacts to the mouse; pauses off-screen / on hidden tab; DPR capped at 1.5 |
| Rotating role text | Hero, both languages | Cycles 4 specialisations with flip transition; static under reduced-motion |
| GSAP hero entrance | Hero | Staggered timeline (greeting → role → desc → CTAs → trust → card → stats → marquee); title words keep the existing CSS mask reveal |
| Lenis smooth scroll | All pages | `lerp .09`, synced to GSAP ticker + ScrollTrigger; anchor links scroll with 76px nav offset; native smooth scroll remains the fallback |
| ScrollTrigger parallax | Hero portrait + card, section titles | Scrubbed `yPercent` on the portrait, card lift, subtle title drift |
| Image reveal masks | Project cards | `clip-path` wipe + inner zoom-out, once per card |
| Staggered group reveals | Services, modules, highlights, safety, services page | GSAP stagger layered on top of the existing IntersectionObserver reveals |
| Process choreography | `#process` (desktop ≥900px) | Steps light up sequentially as you scroll (scrub); mobile keeps the base reveals |
| Magnetic CTAs | Primary/outline/WhatsApp buttons | Fine-pointer only, max ~6px pull, springs back on leave |
| Card tilt + spotlight | Project/service/module/step/review cards | 3D tilt (≤5°) + radial spotlight following the cursor (`--mx/--my`) |
| Custom cursor | Desktop (pointer:fine) only | Dot + trailing ring; expands on links, shows **“View” / “عرض”** label over project images, “Hello / أهلاً” over the portrait; native cursor restored in form fields |
| Marquee strip | Under the hero, EN + AR | Skills/services ticker, pauses on hover, speeds up slightly with scroll velocity, RTL-aware direction |
| Page transitions | All internal `.html` links | Overlay slides in (340ms) then navigates; slides out on load; bfcache-safe; modified clicks / new tabs untouched |
| Theme toggle ripple | Theme button | Decorative expanding circle in the incoming theme colour (WAAPI, non-blocking) |
| Animated counters | Hero stats | Existing counters kept (ease-out, reduced-motion safe) |

**Accessibility / safety rules applied to every effect:**
- `prefers-reduced-motion: reduce` → canvas, GSAP, Lenis, cursor, magnetic,
  tilt, marquee and transitions all off; preloader/overlay removed; content visible.
- Touch devices: cursor, magnetic and tilt never activate (`pointer: fine` check).
- No-JS / CDN failure: reveals fall back to the original IntersectionObserver
  system; preloader hides itself via a CSS failsafe animation.

## 2. Structure upgrades (research §7)

- **Hero sharpened**: availability badge (existing) + rotating specialisation line +
  dual CTA (existing) + new **proof strip** (5★ verified Khamsat review, ITI Angular
  144h, POS running in a real shop, replies <24h) — all facts already present on the site.
- **Projects as case studies**: every card now carries **Problem / My role / Result**
  lines written from the existing descriptions (no invented metrics).
- **Flagship entry**: Cafe Manager / Cafe Pro is marked **“Flagship case study”**
  with a crown badge and highlighted border; its Problem/Role/Result lines come
  from `case-study.html` (offline, Arabic RTL, role permissions, 10-minute backups,
  5-star client review). The Arabic card now correctly links to `case-study-ar.html`
  (previously pointed to the English page).
- Services, process (4 steps), testimonials, FAQ, CV download CTA and footer
  socials were already strong — kept and given the new motion treatment.

## 3. Performance & quality

Images recompressed/resized with Pillow (WebP, quality 80–82, max width 1280px;
portrait 800px):

| File | Before | After |
|---|---|---|
| project4.webp | 2752×1536 · 2179 KB | 1280×714 · **78 KB** |
| project7.webp | 1352×767 · 1051 KB | 1280×726 · **48 KB** |
| project6.webp | 1365×767 · 481 KB | 1280×719 · **24 KB** |
| protofolio.webp | 887×1182 · 1264 KB | 800×1066 · **26 KB** |
| project1/2/3/5.webp | 17–28 KB | 16–27 KB (light squeeze) |

- All project images: `loading="lazy"` + `decoding="async"` + correct `width/height`
  (project4 height fixed 776→714; project7 717→726 and its alt text corrected to
  “Jamr restaurant landing page”).
- SEO: `robots` meta added; Twitter title/description added where missing;
  canonical + `og:url` added as a **commented template** — replace `your-domain.com`
  with the real domain and uncomment (see TODOs in each `<head>`).
- `404.html`: absolute paths (`/style.css`) changed to relative so it works on any
  static host/subpath.
- Focus-visible outlines already existed; added explicit focus rings for form fields;
  footer copyright colour raised from `--muted2` to `--muted` for contrast.
- Mobile: verified **zero horizontal overflow** at 390px on all 9 pages.

## 4. Verification (headless Chrome, local server)

- All 9 pages return 200; no JS page errors.
- GSAP + ScrollTrigger + Lenis load (via local fallback in the test sandbox,
  where the CDN is blocked): 26 ScrollTriggers registered.
- Theme toggle, project filter (landing → 2 cards), contact-form validation
  (3 field errors on empty submit), preloader removal, overlay-out state: all pass.
- Reduced-motion emulation: preloader removed, hero fully opaque, no overflow.
- Note: the headless test browser reports `pointer: coarse`, so cursor/magnetic/
  tilt correctly stayed off there — they activate on real desktop pointers.

## 5. How to deploy (static hosting)

Upload the whole folder (including `vendor/`) to any static host:
GitHub Pages, Netlify, Vercel or Cloudflare Pages — no build step.
Then: (1) set your real domain in the canonical/OG TODO comments,
(2) keep `animations.js` + `vendor/` next to the HTML files,
(3) the EmailJS keys in `script.js` are unchanged.

## 6. Needs Moamen's input

- Real domain for canonical/OG URLs (placeholder `your-domain.com` in comments).
- Optional real metrics for case studies (stores count, transactions/day) —
  currently qualitative outcomes only, per instructions not to invent numbers.
- Optional: a short demo video/GIF of Cafe Pro for the flagship card.
- The contact form still uses the existing EmailJS keys — rotate them if the
  old ones were ever shared publicly.

## V7 — Radical redesign (2026-11-27)

User feedback on V6: animations not visible enough, expected a radical change.
V7 is a full visual redesign inspired by LinkedIn-trending 2026 portfolios
(bento grids, huge typography, dark premium, horizontal showcases) — patterns
only, no copied designs. All original content, links, prices and EN/AR parity
preserved. V6 backed up at ../v6-backup/.

### New design system (v7.css, loads after style.css)
- Dark premium theme, giant display typography (clamp), glassmorphism tiles,
  gradient glow accents, noise texture, 24px radius system.
- Full-screen hero: animated gradient mesh, interactive canvas particles
  (mouse + touch), char-stagger title reveal, rotating role words,
  availability badge with pulsing dot, magnetic CTAs, scroll indicator,
  animated stat counters.
- NEW Bento section ("At a glance"): 8 glass tiles — about+photo, stats,
  services+prices, availability, Cafe Manager flagship, tech stack,
  socials, CTA — with spotlight hover.
- Projects: pinned horizontal-scroll showcase on desktop (GSAP ScrollTrigger),
  vertical stack on mobile; filter keeps working; image parallax, tilt.
- Process progress line scrubbed by scroll; animated FAQ; contact form
  focus/success states kept; glass sticky nav.

### Motion engine (animations.js rewrite)
- LOCAL vendor libs first (vendor/gsap, ScrollTrigger, lenis) → CDN fallback →
  vanilla fallback. Works offline and via file://.
- Visible Motion On/Off toggle in nav (localStorage), respects
  prefers-reduced-motion; content never hidden without JS.
- Preloader hard-capped at 1200ms, click/Esc to skip.
- Custom cursor with "View/عرض" label, magnetic buttons, page transitions.

### Verification (headless Chrome, local server)
- All 9 pages HTTP 200, zero JS page errors, zero horizontal overflow at
  390px and 1440px, GSAP confirmed loaded from local vendor, file:// works.
- Filter, theme toggle, form validation, motion toggle all tested working.
- Screenshots: ../v7-screenshots/ (desktop/mobile hero, bento, projects, AR).

### How to open
Best: local server — `npx serve .` or VS Code Live Server.
Also works by double-clicking index.html (file://) — animations included.

### Still needs Moamen
- Real domain for canonical/OG URLs (placeholder TODO in <head>).
- Real metrics for case studies if desired (currently qualitative only).
