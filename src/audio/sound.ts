/**
 * Between the site and the sound engine: the on and off choice, the bars in the header, and what the engine hears about
 * the page. Runs once for the whole visit. The engine itself is made at the first click that asks for sound.
 */
import { isReduced } from '../motion/preference';
import { Engine } from './engine';

const KEY = 'auraliss-sound';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const supported = 'AudioContext' in window;

let engine: Engine | null = null;
let wanted = read() === 'on';

const button = () => document.querySelector<HTMLButtonElement>('[data-sound]');
const pageName = () => document.querySelector<HTMLElement>('main')?.dataset.page ?? 'home';

/** True when the visitor has made a choice before, on this visit or an earlier one. */
export const hasChosen = () => !supported || read() !== null;

/** Switches the sound on or off and remembers it. To switch on, call this inside a click or key press. */
export function setSound(on: boolean) {
  wanted = on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* Storage can be blocked. The choice then lasts for this visit. */ }
  if (on) begin();
  else void engine?.stop();
  show();
}

function begin(fade?: number) {
  if (!supported) return;
  if (!engine) {
    engine = new Engine(matchMedia('(pointer: coarse)').matches || innerWidth < 640);
    engine.page(pageName());
    // A phone call or another app can take the sound away. The next tap brings it back.
    engine.ctx.addEventListener('statechange', wait);
    const files: string[] = JSON.parse(button()?.dataset.stems ?? '[]');
    if (files.length) engine.stems(files).catch((error) => console.warn('A sound file could not be played.', error));
  }
  disarm();
  void engine.start(fade);
  setTimeout(wait, 600);
  watchPage();
  draw();
}
/** The browser did not let the sound start, or took it away: the bars lie down until the next click. */
function wait() {
  if (!engine?.on || document.hidden || engine.ctx.state === 'running') return;
  void engine.stop();
  arm();
}

/* ---------- a remembered "on" waits for the first click, tap or key: browsers allow nothing sooner ---------- */

const GESTURES = ['pointerup', 'click', 'keydown'] as const;
function first(event: Event) {
  if ((event.target as Element | null)?.closest?.('[data-sound]') || (navigator.userActivation && !navigator.userActivation.isActive)) return;
  begin();
  show();
}
function arm() { GESTURES.forEach((name) => addEventListener(name, first, { capture: true, passive: true })); show(); }
function disarm() { GESTURES.forEach((name) => removeEventListener(name, first, { capture: true })); }

/* ---------- the button in the header ---------- */

const playing = () => !!engine?.on && wanted;
function show() {
  const b = button();
  b?.setAttribute('aria-pressed', String(playing()));
  b?.querySelectorAll<HTMLElement>('i').forEach((bar) => { bar.style.transform = ''; });
  draw();
}

let frame = 0, last = 0, scrolled = 0, fast = 0, sent = 0;
const strength = [0, 0, 0, 0, 0], usual = [0, 0, 0, 0, 0], shown = [0, 0, 0, 0, 0];
/** Moves the bars with the sound, and tells the engine how fast the page is scrolling. Runs only while there is sound. */
function draw() {
  if (frame || !playing()) return;
  last = performance.now();
  scrolled = scrollY;
  const step = (now: number) => {
    if (!playing() || document.hidden) { frame = 0; return; }
    frame = requestAnimationFrame(step);
    const dt = (now - last) / 1000;
    if (dt < 0.03) return;
    last = now;
    const moved = Math.abs(scrollY - scrolled) / innerHeight / dt;
    scrolled = scrollY;
    // A jump to another page is not scrolling.
    const goal = moved > 14 ? 0 : Math.min(1, moved / 2.4);
    fast += (goal - fast) * (1 - Math.exp(-dt * (goal > fast ? 5 : 1.4)));
    if (now - sent > 120) { sent = now; engine!.scroll(fast < 0.04 ? 0 : fast); }
    if (isReduced()) return;
    engine!.levels(strength);
    button()?.querySelectorAll<HTMLElement>('i').forEach((bar, i) => {
      // The sound is calm, so each bar shows how far its band is from where it usually is.
      usual[i]! += (strength[i]! - usual[i]!) * Math.min(1, dt * 0.6);
      const goal = strength[i]! < 0.02 ? 0.1 : Math.min(1, Math.max(0.16, 0.5 + (strength[i]! - usual[i]!) * 5));
      shown[i]! += (goal - shown[i]!) * Math.min(1, dt * 10);
      bar.style.transform = `scaleY(${shown[i]!.toFixed(3)})`;
    });
  };
  frame = requestAnimationFrame(step);
}

/* ---------- what the page tells the engine ---------- */

let sections: IntersectionObserver | null = null, arrivals: IntersectionObserver | null = null;
function watchPage() {
  sections?.disconnect();
  arrivals?.disconnect();
  if (!engine) return;
  // The section across the middle of the screen sets how open the sound is.
  sections = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) engine!.section((e.target as HTMLElement).dataset.scene ?? ''); }), { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('[data-scene]').forEach((el) => sections!.observe(el));
  // The same limits as the entrances on the stage, in src/stage/actor.ts.
  arrivals = new IntersectionObserver((all) => all.forEach((e) => {
    if (!e.isIntersecting) return;
    const who = (e.target as HTMLElement).dataset.actor as 'ayam' | 'zyren', r = e.boundingClientRect;
    engine!.chime(who, ((r.left + r.width / 2) / innerWidth) * 2 - 1);
  }), { rootMargin: '-10% 0px -18% 0px' });
  document.querySelectorAll('[data-actor="ayam"], [data-actor="zyren"]').forEach((el) => arrivals!.observe(el));
}

const CLICKABLE = 'a, button, select, summary, input, textarea, label';
let over: Element | null = null, lastTick = 0;
addEventListener('pointerover', (event) => {
  if (!playing() || event.pointerType !== 'mouse') return;
  const target = (event.target as Element).closest?.(CLICKABLE) ?? null;
  if (target && target !== over && event.timeStamp - lastTick > 70) { lastTick = event.timeStamp; engine!.click(false); }
  over = target;
}, { passive: true });

document.addEventListener('click', (event) => {
  const target = event.target as Element;
  if (target.closest('[data-sound]')) { setSound(!playing()); return; }
  if (playing() && target.closest(CLICKABLE)) engine!.click(true);
});

document.addEventListener('astro:before-preparation', () => engine?.leave());
document.addEventListener('astro:page-load', () => {
  if (!engine) { if (wanted && supported) arm(); return; }
  scrolled = scrollY;
  engine.page(pageName());
  if (playing()) watchPage();
});
document.addEventListener('visibilitychange', () => {
  if (!engine || !wanted) return;
  if (document.hidden) void engine.stop(0.2);
  else begin(1.2);
  show();
});
document.addEventListener('motion:change', show);
if (!supported) button()?.setAttribute('hidden', '');

declare global { interface Window { __sound?: () => Engine | null } }
if (import.meta.env.DEV || new URLSearchParams(location.search).has('stage')) window.__sound = () => engine;
