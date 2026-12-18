/** Home: the decoded statement, the shutter, the net of questions, the light over the team, the name that stretches. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ease, time } from '../tokens';
import { alive, all, atEnd, mix, onPhone, part, scrub, settle, soft, trace } from './kit';

const GLYPHS = 'aenorstuilcdmhfgpvy';

/** The lines rise as before. The words in them are still unreadable until a cursor has passed. */
export function decode(el: HTMLElement) {
  let parts: { node: Text; text: string; from: number }[] = [], total = 0, shown = -1;
  const small = onPhone(), cursor = Object.assign(document.createElement('i'), { className: 'scan-cursor' });
  cursor.setAttribute('aria-hidden', 'true');
  Object.assign(cursor.style, { position: 'absolute', width: '2px', background: 'currentColor', boxShadow: '0 0 1.2em 0.25em rgb(44 221 203 / 0.75)', pointerEvents: 'none', opacity: '0', left: '0', top: '0' });
  const home = el.closest('section')!;
  home.append(cursor);
  atEnd(() => { parts.forEach((p) => { p.node.data = p.text; }); cursor.remove(); });
  const collect = () => {
    parts = [];
    total = 0;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) if (n.data.trim()) { parts.push({ node: n, text: n.data, from: total }); total += n.data.length; n.parentElement!.style.whiteSpace = 'nowrap'; }
  };
  const range = document.createRange();
  scrub(el, (p) => {
    // The lines are cut again when the window changes, so the letters are collected again.
    if (!parts.length || !parts[0]!.node.isConnected) { collect(); shown = -1; }
    const head = Math.round(soft(p) * (total + 1)), ahead = small ? 10 : 26;
    if (head === shown && p > 0 && p < 1) return;
    shown = head;
    for (const { node, text, from } of parts) {
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const at = from + i, c = text[i]!;
        out += at < head || c === ' ' || p >= 1 ? c : at > head + ahead && (at * 7) % 3 === 0 ? ' ' : GLYPHS[(at * 13 + head * 5) % GLYPHS.length]!;
      }
      if (node.data !== out) node.data = out;
    }
    const here = parts.find((q) => head < q.from + q.text.length) ?? parts.at(-1);
    if (!here || p <= 0 || p >= 1) { cursor.style.opacity = '0'; return; }
    const at = Math.min(Math.max(0, head - here.from), here.node.data.length - 1);
    range.setStart(here.node, at);
    range.setEnd(here.node, at + 1);
    const r = range.getBoundingClientRect(), b = home.getBoundingClientRect();
    cursor.style.opacity = '1';
    cursor.style.height = `${r.height * 0.86}px`;
    cursor.style.transform = `translate(${r.left - b.left}px, ${r.top - b.top + r.height * 0.08}px)`;
  }, { from: 'top 78%', to: 'center 46%', smooth: 0.35 });
}

/** A shutter opens on the scene. The scene behind it plays as it always did. */
export function iris(el: HTMLElement) {
  const clock = el.querySelector('[data-time]')!, two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  el.style.visibility = 'visible';
  atEnd(() => { el.style.visibility = ''; });
  scrub(el, (p) => {
    const far = Math.hypot(innerWidth, innerHeight) / 2, k = soft(part(p, 0.12, 1)), r = mix(0, far * 1.15, k ** 1.5) + part(p, 0.02, 0.16) * 26;
    el.style.setProperty('--y', `${innerHeight / 2 - el.getBoundingClientRect().top}px`);
    el.style.setProperty('--r', `${r.toFixed(1)}px`);
    el.style.setProperty('--box', `${Math.min(innerWidth * 0.84, 150 + r * 1.9).toFixed(0)}px`);
    el.style.setProperty('--finder', String(part(p, 0.02, 0.12) * (1 - part(p, 0.74, 0.98))));
    // The clock counts the scroll, 25 pictures a second.
    const f = p * 175;
    clock.textContent = `00:00:${two(f / 25)}:${two(f % 25)}`;
    el.style.visibility = p >= 1 ? 'hidden' : 'visible';
  }, { from: 'top bottom', to: 'top top', smooth: 0.25, trigger: el.parentElement! });
}

/** Points circle their question, and as they come closer they link. */
export function graph(el: HTMLElement) {
  const svg = el.querySelector('svg')!, nodes = all<SVGCircleElement>(svg, '[data-node]').map((dot) => { const [h, a, r] = dot.dataset.node!.split(',').map(Number) as [number, number, number]; return { dot, h, a, r, x: 0, y: 0 }; });
  const hubs = all<SVGGElement>(svg, '.hub').map((g) => { const c = g.querySelector('circle')!; return { g, x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) }; });
  const links = all<SVGPathElement>(svg, '[data-link]').map((line, i, list) => { const [a, b] = line.dataset.link!.split(',').map(Number) as [number, number]; return { line, a, b, at: i / list.length }; });
  let p = 0, spin = 0;
  const place = (i: number) => (i < 0 ? hubs[-1 - i]! : nodes[i]!);
  const draw = () => {
    const k = soft(part(p, 0.05, 0.7)), size = svg.clientWidth / 1000;
    for (const n of nodes) {
      const hub = hubs[n.h]!, a = n.a + (1 - k) * (2.6 + n.h * 0.7) * (n.h % 2 ? -1 : 1) + spin * (n.h % 2 ? -1 : 1), r = n.r * mix(1.75, 1, k);
      n.x = hub.x + Math.cos(a) * r;
      n.y = hub.y + Math.sin(a) * r * 0.72;
      n.dot.setAttribute('cx', n.x.toFixed(1));
      n.dot.setAttribute('cy', n.y.toFixed(1));
      n.dot.style.opacity = String(part(p, 0, 0.2));
    }
    for (const l of links) {
      const a = place(l.a), b = place(l.b);
      l.line.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      trace(l.line, settle(part(p, 0.35 + l.at * 0.4, 0.55 + l.at * 0.45)), Math.hypot(a.x - b.x, a.y - b.y) * size);
    }
    hubs.forEach((h, i) => { const s = settle(part(p, i * 0.06, 0.3 + i * 0.06)); h.g.style.opacity = String(s); });
  };
  scrub(svg, (v) => { p = v; draw(); }, { from: 'top 82%', to: 'center 45%' });
  // It never stands quite still.
  if (!onPhone()) alive(svg, (t) => { spin = Math.sin(t * 0.21) * 0.11; if (p > 0) draw(); });
}

/** One light passes over all portraits. */
export function sweep(el: HTMLElement) {
  const frames = all(el, '.frame');
  frames.forEach((f) => { f.dataset.sweep = ''; });
  atEnd(() => frames.forEach((f) => { delete f.dataset.sweep; f.querySelector('svg')!.style.clipPath = ''; }));
  scrub(el, (p) => {
    const box = el.getBoundingClientRect(), x = box.left + box.width * 1.12 * soft(p);
    for (const f of frames) {
      const r = f.getBoundingClientRect(), k = onPhone() ? p : part(x, r.left, r.right);
      f.querySelector('svg')!.style.clipPath = k >= 1 ? '' : `inset(0 ${(100 - k * 100).toFixed(1)}% 0 0)`;
      f.style.setProperty('--sweep', `${(k * 100).toFixed(1)}%`);
      f.style.setProperty('--lit', String(Math.min(1, k * 12) * (1 - part(k, 0.9, 1))));
    }
  }, { from: 'top 74%', to: 'top 22%' });
}

/** Scroll speed pulls the letters tall, each a little later than the one before. Then the lines come up. */
export function wordmark(el: HTMLElement) {
  const letters = all(el, '.name span'), lines = all(el, 'li'), pull = letters.map(() => ({ v: 0, s: 0 })), small = onPhone();
  let last = scrollY, fast = 0;
  alive(el, (_t, dt) => {
    const speed = (scrollY - last) / innerHeight / Math.max(dt, 0.008);
    last = scrollY;
    if (Math.abs(speed) < 12) fast += (Math.min(1.6, Math.abs(speed) * 0.55) - fast) * (1 - Math.exp(-dt * 9));
    pull.forEach((q, i) => {
      // Springs, so they overshoot a little when the scroll stops.
      const middle = 1 - Math.abs(i / (letters.length - 1) - 0.5) * 0.7, w = 15 - i * 0.7;
      q.s += (w * w * (fast * middle - q.v) - 2 * 0.32 * w * q.s) * dt;
      q.v += q.s * dt;
      letters[i]!.style.transform = `scaleY(${(1 + q.v * (small ? 0.5 : 0.85)).toFixed(3)})`;
      if (!small) letters[i]!.style.fontVariationSettings = `'SHRP' 100, 'wght' ${Math.round(180 + Math.min(1, Math.max(0, q.v)) * 260)}`;
    });
  });
  atEnd(() => letters.forEach((l) => { l.style.transform = ''; l.style.fontVariationSettings = ''; }));
  const tl = gsap.timeline({ paused: true });
  lines.forEach((li, i) => {
    const what = li.querySelector('.what')!, state = li.querySelector('.state')!, dots = li.querySelector('.dots')!, full = what.textContent!, typed = { n: 0 }, at = i * 0.42;
    atEnd(() => { what.textContent = full; });
    tl.set(li, { visibility: 'visible' }, at)
      .fromTo(typed, { n: 0 }, { n: full.length, duration: small ? 0.01 : full.length * 0.035, ease: 'none', onUpdate: () => { what.textContent = full.slice(0, Math.ceil(typed.n)) || '\u00a0'; } }, at)
      .fromTo(dots, { scaleX: 0 }, { scaleX: 1, duration: time.ui, ease: ease.settle }, at + 0.22)
      .fromTo(state, { opacity: 0 }, { opacity: 1, duration: time.react }, at + 0.62);
  });
  gsap.set(lines, { visibility: 'hidden' });
  ScrollTrigger.create({ trigger: lines[0]!.parentElement!, start: 'top 84%', once: true, onEnter: () => tl.play() });
}
