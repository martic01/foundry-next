'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, ChevronsDown } from 'lucide-react';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Each stage gets a short PAUSE: while the visitor keeps scrolling, the camera stays put and the write-up stays
// on screen, so nobody scrolls past it. HOLD_VH is how much extra scrolling each pause lasts.
const HOLD_VH = 30; // a little extra scrolling distance per stage, so a fast flick still lands on the pause
const LOCK_MS = 2000; // how long the page holds still (scrolling is blocked) at each stage
const holdPoint = (s) => (typeof s.hold === 'number' ? s.hold : s.to > 1 ? 1 : (s.from + s.to) / 2);

// Turns the scroll position (0..1 over the whole section, pauses included) into the camera progress (0..1).
function makeWarp(stages, baseSpanVh) {
  const holds = stages.map(holdPoint).sort((a, b) => a - b);
  const d = HOLD_VH / baseSpanVh; // length of one pause, in camera-progress units
  const total = 1 + holds.length * d;
  const fn = (u) => {
    const x = clamp(u) * total;
    let passed = 0;
    for (const h of holds) {
      const at = x - passed;
      if (at <= h) break;
      if (at <= h + d) return Math.min(1, h);
      passed += d;
    }
    return clamp(x - passed);
  };
  // where each pause sits on the scroll bar (0..1), and how wide it is: used to hold the page still there
  fn.centers = holds.map((h, i) => (h + i * d + d / 2) / total);
  fn.half = d / 2 / total;
  return fn;
}

// Is this browser able to show a tour? (canvas 2D + no reduced-motion request)
export function canTour() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const c = document.createElement('canvas');
    return !!(c.getContext && c.getContext('2d'));
  } catch {
    return false;
  }
}

// A scroll-driven walk through a 3D scene drawn on a canvas.
//   load()      -> Promise<{ build(), path, hands?, opens(p), handsAlpha(p) }>  (lazy: the models are big)
//   intro       -> the heading shown while the visitor is still outside
//   stages      -> [{ id, from, to, hold?, side, icon, title, text, extra, noCta }]  (hold: where the camera pauses; default the middle of from..to)
//     (noCta: a showcase card with no enquiry button)
//   address     -> shown on the signs inside the scene
export default function SceneTour({ id, label, height = '520vh', load, intro, stages, address, links, theme = 'light', children }) {
  const [active, setActive] = useState(false);
  useEffect(() => { setActive(canTour()); }, []);
  if (!active) return children; // server render, reduced motion, no canvas: the plain section
  return <Tour id={id} label={label} height={height} load={load} intro={intro} stages={stages} address={address} links={links} theme={theme} />;
}

function Tour({ id, label, height, load, intro, stages, address, links, theme }) {
  const baseSpanVh = Math.max(200, (parseFloat(height) || 520) - 100);
  const totalHeight = `${baseSpanVh + stages.length * HOLD_VH + 100}vh`;
  const lockRef = useRef({ until: 0, noLockUntil: 0 }); // the pause in progress; noLockUntil lets 'Skip tour' glide through
  const [hint, setHint] = useState({ mode: 0, frac: 0 }); // 0 nothing, 1 pausing, 2 'keep scrolling'
  const stagesRef = useRef(stages); // read once per mount: a new array on every parent render must not rebuild the scene
  stagesRef.current = stages;
  const outerRef = useRef(null);
  const canvasRef = useRef(null);
  const [p, setP] = useState(0); // eased progress, drives the overlay
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const gold = '#e8c36a';

  useEffect(() => {
    const outer = outerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    const warp = makeWarp(stagesRef.current, baseSpanVh);
    const armed = warp.centers.map(() => true);
    let lockY = 0, goUntil = 0, lastHint = 0;
    const blockScroll = (e) => { if (performance.now() < lockRef.current.until) e.preventDefault(); };
    const blockKeys = (e) => { if (performance.now() < lockRef.current.until && [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) e.preventDefault(); };
    window.addEventListener('wheel', blockScroll, { passive: false });
    window.addEventListener('touchmove', blockScroll, { passive: false });
    window.addEventListener('keydown', blockKeys);
    let cancelled = false, scene = null, mod = null, hands = null, render = null, cameraAt = null;
    let u = 0, target = 0, shown = 0, raf = 0, visible = false, w = 0, h = 0, lastP = -1, dirty = true, lastDraw = 0;

    const measure = () => {
      const r = outer.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      u = clamp(-r.top / span);
      target = warp(u);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty = true;
    };
    const tick = (t) => {
      raf = 0;
      if (!visible) return;
      measure();
      const now = performance.now();
      const L = lockRef.current;
      if (scene) {
        if (now < L.until) {
          if (Math.abs(window.scrollY - lockY) > 1) window.scrollTo(0, lockY); // hold the page still
          if (now - lastHint > 60) { lastHint = now; setHint({ mode: 1, frac: 1 - (L.until - now) / LOCK_MS }); }
        } else {
          if (L.until) { L.until = 0; goUntil = now + 2600; setHint({ mode: 2, frac: 1 }); }
          if (goUntil && now > goUntil) { goUntil = 0; setHint({ mode: 0, frac: 0 }); }
          for (let i = 0; i < warp.centers.length; i++) {
            const gap = Math.abs(u - warp.centers[i]);
            if (gap <= warp.half && armed[i] && u > 0.002 && u < 0.998 && now > L.noLockUntil) {
              armed[i] = false; L.until = now + LOCK_MS; lockY = window.scrollY; goUntil = 0;
              setHint({ mode: 1, frac: 0 });
              break;
            } else if (gap > warp.half + 0.03) armed[i] = true;
          }
        }
      }
      const d = target - shown;
      if (Math.abs(d) > 0.0004) { shown += d * 0.14; dirty = true; } else shown = target;
      if (scene && scene.env.animated && t - lastDraw > 34) dirty = true; // lights and dance floor keep moving
      if (scene && dirty && w) {
        lastDraw = t;
        const cam = cameraAt(mod.path, shown);
        render(ctx, scene, w, h, { ...cam, opens: mod.opens(shown), time: t, address, hands, handsAlpha: hands ? mod.handsAlpha(shown) : 0, handsRise: mod.handsRise ? mod.handsRise(shown) : 0 });
        dirty = false;
        if (Math.abs(shown - lastP) > 0.002) { lastP = shown; setP(shown); }
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { dirty = true; start(); } }, { rootMargin: '100px' });
    io.observe(outer);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    // load the scene and the (large) model data only once this section is wanted
    const begin = async () => {
      try {
        const [m, engine, handsJson] = await Promise.all([load(), import('../lib/room3d/engine'), import('../lib/models/hands.json')]);
        if (cancelled) return;
        mod = m; render = engine.render; cameraAt = engine.cameraAt; hands = handsJson.default || handsJson;
        scene = m.build();
        dirty = true; setReady(true); start();
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    const loader = new IntersectionObserver(([e]) => { if (e.isIntersecting) { loader.disconnect(); begin(); } }, { rootMargin: '600px' });
    loader.observe(outer);
    return () => { window.removeEventListener('wheel', blockScroll); window.removeEventListener('touchmove', blockScroll); window.removeEventListener('keydown', blockKeys); lockRef.current.until = 0; cancelled = true; cancelAnimationFrame(raf); io.disconnect(); loader.disconnect(); ro.disconnect(); };
  }, [load, address, baseSpanVh]);

  const skip = () => {
    const o = outerRef.current;
    lockRef.current.until = 0;
    lockRef.current.noLockUntil = performance.now() + 3000; // let the page glide past the pauses
    if (o) window.scrollTo({ top: o.offsetTop + o.offsetHeight - window.innerHeight * 0.4, behavior: 'smooth' });
  };
  const opacityOf = (s) => {
    const fade = 0.04;
    return clamp(Math.min((p - s.from) / fade, (s.to - p) / fade));
  };
  const bg = theme === 'night' ? 'bg-[#120c24]' : 'bg-[#1d1f24]';

  return (
    <section id={id} aria-label={label} ref={outerRef} className="relative" style={{ height: totalHeight }}>
      <div className={`sticky top-0 h-screen w-full overflow-hidden ${bg}`}>
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {!ready && !failed && <p className="absolute inset-0 flex items-center justify-center text-sm font-medium text-white/80">Loading the 3D tour…</p>}
        {failed && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/80">The 3D tour couldn&apos;t load. You can still message us below.</p>}

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-6 text-center" style={{ opacity: opacityOf({ from: -1, to: intro.to }), pointerEvents: p < intro.to - 0.04 ? 'auto' : 'none' }}>
          <div className="mb-3 flex flex-col items-center gap-1 text-xs font-semibold uppercase tracking-widest text-white/90 [text-shadow:0_1px_6px_rgba(0,0,0,.7)]">
            Scroll to step inside
            <ChevronsDown className="h-5 w-5 animate-bounce" />
          </div>
          <div className="max-w-2xl rounded-2xl bg-black/60 px-5 py-4 text-white shadow-2xl backdrop-blur-sm">
            <p className="eyebrow mb-2 !text-[#e8c36a]">{intro.eyebrow}</p>
            <h2 className="mb-2 font-display text-xl font-extrabold sm:text-3xl">{intro.title}</h2>
            {intro.body}
          </div>
        </div>

        {stages.map((s) => {
          const o = opacityOf(s);
          if (o <= 0.01) return null;
          const live = o > 0.6;
          const pos = s.side === 'left' ? 'sm:left-8 sm:right-auto' : 'sm:right-8 sm:left-auto';
          return (
            <div key={s.id} className={`absolute inset-x-4 bottom-6 sm:bottom-auto sm:top-1/2 sm:w-[22rem] sm:-translate-y-1/2 ${pos}`} style={{ opacity: o, transform: `translateY(${(1 - o) * 14}px)`, pointerEvents: live ? 'auto' : 'none' }}>
              <div className="rounded-2xl border border-white/15 bg-black/60 p-5 text-white shadow-2xl backdrop-blur-md">
                <div className="mb-2 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#caa03a]/25 text-[#e8c36a]"><s.icon className="h-5 w-5" strokeWidth={2} /></span>
                  <h3 className="font-display text-lg font-extrabold">{s.title}</h3>
                </div>
                <p className={`${s.noCta ? '' : 'mb-4 '}text-sm leading-relaxed text-white/85`}>{s.text}</p>
                {!s.noCta && links?.ask?.[s.id] && (
                  <a href={links.ask[s.id]} target="_blank" rel="noopener noreferrer" tabIndex={live ? 0 : -1} className="cta-btn w-full justify-center">
                    <MessageCircle className="h-4 w-4" /> Make enquiry
                  </a>
                )}
                {s.extra && <div className={`${s.noCta ? 'mt-3' : 'mt-3'} text-xs text-white/75`}>{s.extra}</div>}
              </div>
            </div>
          );
        })}

        <div className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col gap-2 sm:flex" aria-hidden="true">
          {stages.map((s) => (
            <span key={s.id} className={`h-2 w-2 rounded-full transition ${p >= s.from - 0.02 && p <= s.to ? 'scale-125' : 'bg-white/35'}`} style={p >= s.from - 0.02 && p <= s.to ? { background: gold } : undefined} />
          ))}
        </div>
        {hint.mode === 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 hidden justify-center sm:flex" aria-hidden="true">
            <div className="w-56 rounded-full bg-black/60 px-4 py-2 text-center text-[0.7rem] font-semibold uppercase tracking-widest text-[#e8c36a] backdrop-blur">
              Take a moment to read
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#e8c36a]" style={{ width: `${Math.round(hint.frac * 100)}%` }} /></div>
            </div>
          </div>
        )}
        {hint.mode === 2 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 hidden justify-center sm:flex" aria-hidden="true">
            <div className="flex items-center gap-1.5 rounded-full bg-black/60 px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-widest text-white/90 backdrop-blur">
              Keep scrolling <ChevronsDown className="h-4 w-4 animate-bounce" />
            </div>
          </div>
        )}
        <button type="button" onClick={skip} className="absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black/70">
          Skip tour
        </button>
      </div>
    </section>
  );
}
