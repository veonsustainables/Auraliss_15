/** Research, Blog, the blog post and Contact. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ease, time } from '../tokens';
import { alive, all, atEnd, mix, onPhone, part, scrub, settle, soft } from './kit';

/** The staircase turns and climbs. Papers at the back step into the dark. */
export function helix(el: HTMLElement) {
  const spiral = el.querySelector<HTMLElement>('.spiral')!, papers = all(el, '.paper'), middle = (papers.length - 1) / 2;
  atEnd(() => { spiral.style.transform = ''; papers.forEach((p) => { p.style.transform = ''; p.style.opacity = ''; }); });
  let p = 0, lag = 0;
  const draw = () => {
    const w = spiral.offsetWidth, turn = mix(150, -330, p) + lag, rise = mix(middle * 0.62, -middle * 0.62, p), wide = mix(0.5, 1.25, settle(part(p, 0, 0.3)));
    spiral.style.transform = 'rotateX(-9deg)';
    papers.forEach((paper, i) => {
      const k = i - middle, a = k * 48 + turn, back = 0.5 - 0.5 * Math.cos((a * Math.PI) / 180), y = (k + rise) * w * 0.36;
      paper.style.transform = `rotateY(${a.toFixed(1)}deg) translate3d(0, ${y.toFixed(1)}px, ${(w * wide).toFixed(1)}px)`;
      paper.style.opacity = (mix(1, 0.2, soft(back)) * (1 - soft(part(Math.abs(y), w * 1.35, w * 2.1)))).toFixed(3);
    });
  };
  scrub(el, (v) => { p = v; draw(); });
  if (!onPhone()) alive(el, (t) => { lag = Math.sin(t * 0.4) * 5; draw(); });
}

export function years(el: HTMLElement) {
  const rule = el.querySelector<HTMLElement>('.rule')!, items = all(el, 'li'), knob = el.querySelector<HTMLElement>('.knob')!, small = onPhone();
  atEnd(() => { rule.style.removeProperty('--run'); knob.style.opacity = ''; items.forEach((i) => { i.dataset.lit = ''; }); });
  scrub(rule, (p) => {
    const k = soft(p);
    rule.style.setProperty('--run', k.toFixed(4));
    knob.style.opacity = String(part(p, 0.01, 0.06));
    knob.style.transform = small ? `translateY(${k * rule.clientHeight}px)` : `translateX(${k * rule.clientWidth}px)`;
    items.forEach((i, n) => i.toggleAttribute('data-lit', k >= n / items.length + 0.02));
  }, { from: 'top 72%', to: small ? 'bottom 55%' : 'top 24%', smooth: 0.6 });
}

export function deck(el: HTMLElement) {
  const cards = all(el, 'li'), middle = (cards.length - 1) / 2, small = onPhone(), step = small ? 9 : 14;
  atEnd(() => cards.forEach((c) => { c.style.transform = ''; }));
  scrub(el, (p) => cards.forEach((c, i) => {
    const k = i - middle, out = settle(part(p, 0.08 + (cards.length - i) * 0.05, 0.6 + (cards.length - i) * 0.05)), lift = Math.sin(Math.PI * part(p, 0.1 + i * 0.05, 0.6 + i * 0.05));
    c.style.transform = `translateY(${(mix(60, 0, soft(part(p, 0, 0.15))) - lift * 14).toFixed(1)}px) rotate(${mix(k * 1.2, k * step, out).toFixed(2)}deg)`;
  }), { from: 'top 8%', to: 'bottom 105%' });
}

/** The topics are magnets. Each post is held by a spring that grows strong as you scroll, and by the pointer a little. */
export function topics(el: HTMLElement) {
  const board = el.querySelector<HTMLElement>('.board')!, chips = all<HTMLButtonElement>(el, '[data-chip]'), small = onPhone();
  const posts = all(el, '[data-post]').map((li, i) => ({ li, x: 0, y: 0, vx: 0, vy: 0, fx: [0.75, -0.55, -0.9][i % 3]!, fy: [0.62, 0.95, 0.35][i % 3]!, turn: [9, -7, 6][i % 3]!, seed: i * 2.1 }));
  const press = (event: Event) => { const b = event.currentTarget as HTMLElement, on = b.getAttribute('aria-pressed') !== 'true'; chips.forEach((c) => c.setAttribute('aria-pressed', String(on && c === b))); };
  chips.forEach((c) => c.addEventListener('click', press));
  atEnd(() => { chips.forEach((c) => c.removeEventListener('click', press)); posts.forEach((q) => { q.li.style.transform = ''; }); });
  let pull = 0;
  const loose = () => ({ w: board.clientWidth * (small ? 0.12 : 0.42), h: small ? 26 : 150 });
  posts.forEach((q) => { const l = loose(); q.x = q.fx * l.w; q.y = q.fy * l.h; });
  scrub(board, (p) => { pull = part(p, 0.35, 0.9); }, { from: 'top 85%', to: 'center 60%', smooth: 0.2 });
  alive(board, (t, dt) => {
    const l = loose();
    for (const q of posts) {
      const free = 1 - soft(pull), tx = (q.fx * l.w + Math.sin(t * 0.6 + q.seed) * 16) * free, ty = (q.fy * l.h + Math.cos(t * 0.5 + q.seed) * 12) * free, w = mix(3, 11, pull);
      q.vx += (w * w * (tx - q.x) - 2 * 0.42 * w * q.vx) * dt;
      q.vy += (w * w * (ty - q.y) - 2 * 0.42 * w * q.vy) * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.li.style.transform = Math.abs(q.x) + Math.abs(q.y) < 0.4 && pull >= 1 ? '' : `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) rotate(${(q.turn * free + q.vx * 0.004).toFixed(2)}deg)`;
    }
  });
}

export function rail(el: HTMLElement) {
  const links = all<HTMLAnchorElement>(el, 'a'), heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))!), text = heads[0]!.parentElement!;
  const read = () => {
    const line = innerHeight * 0.42, box = text.getBoundingClientRect(), now = heads.reduce((n, h, i) => (h.getBoundingClientRect().top < line ? i : n), -1);
    links.forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    heads.forEach((h, i) => h.toggleAttribute('data-reading', i === now));
    el.style.setProperty('--read', String(part(line, heads[0]!.getBoundingClientRect().top, box.bottom)));
  };
  // Straight to the heading, with the keyboard there too.
  const go = (event: MouseEvent) => {
    const i = links.indexOf(event.currentTarget as HTMLAnchorElement), head = heads[i]!;
    event.preventDefault();
    event.stopPropagation();
    history.replaceState(history.state, '', links[i]!.hash);
    head.tabIndex = -1;
    head.style.outline = 'none';
    head.focus({ preventScroll: true });
    head.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  links.forEach((a) => a.addEventListener('click', go));
  atEnd(() => { links.forEach((a) => a.removeEventListener('click', go)); heads.forEach((h) => h.removeAttribute('data-reading')); });
  ScrollTrigger.create({ trigger: text, start: 'top bottom', end: 'bottom top', onUpdate: read, onRefresh: read });
  read();
}

/** Contact: the fields come up one after the other, each checked by a line of light. On sending, a packet leaves. */
export function boot(el: HTMLElement) {
  const form = el as HTMLFormElement, fields = all(form, '[data-field]'), small = onPhone(), tl = gsap.timeline({ delay: 0.75 });
  fields.forEach((f, i) => {
    const input = f.querySelector<HTMLElement>('input, select, textarea')!, label = f.querySelector<HTMLElement>('label')!, tick = Object.assign(document.createElement('i'), { className: 'boot-tick' }), at = i * (small ? 0.1 : 0.19);
    tick.setAttribute('aria-hidden', 'true');
    Object.assign(tick.style, { position: 'absolute', right: '0', top: '0.35em', width: '0.55rem', height: '0.9rem', border: 'solid var(--turquoise)', borderWidth: '0 2px 2px 0', rotate: '42deg', pointerEvents: 'none' });
    f.append(tick);
    atEnd(() => tick.remove());
    tl.from(label, { opacity: 0, x: -10, duration: time.ui, ease: ease.settle, clearProps: 'all' }, at)
      .from(input, { clipPath: 'inset(0 100% 0 0)', duration: 0.85, ease: ease.settle, clearProps: 'clipPath' }, at + 0.06)
      .fromTo(input, { backgroundColor: 'rgba(44, 221, 203, 0.4)' }, { backgroundColor: 'rgba(44, 221, 203, 0.08)', duration: 0.9, ease: 'power2.out', clearProps: 'backgroundColor' }, at + 0.2)
      .fromTo(tick, { scale: 0, opacity: 1 }, { scale: 1, duration: 0.3, ease: 'back.out(2.5)' }, at + 0.5)
      .to(tick, { opacity: 0, duration: 0.5 }, at + 1.3);
  });
  tl.from(form.querySelector('.button'), { opacity: 0, y: 12, duration: time.ui, ease: ease.settle, clearProps: 'all' }, fields.length * (small ? 0.1 : 0.19));
  const sent = (event: Event) => { if ((event as CustomEvent<boolean>).detail) packet(form, small ? 26 : 60); };
  form.addEventListener('form:checked', sent);
  atEnd(() => form.removeEventListener('form:checked', sent));
}

/** Particles leave the button in a stream and pass out of the picture. Nothing is sent: the message above the form says so. */
function packet(form: HTMLElement, count: number) {
  const b = form.querySelector('.button')!.getBoundingClientRect(), canvas = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight }), pen = canvas.getContext('2d')!;
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 'var(--z-header)' });
  document.body.append(canvas);
  const bits = Array.from({ length: count }, (_, i) => ({ at: (i / count) * 0.55 + Math.random() * 0.1, x: b.left + Math.random() * b.width, y: b.top + Math.random() * b.height, size: 1.5 + Math.random() * 3.2, sway: (Math.random() - 0.5) * 70, white: Math.random() < 0.35 }));
  // Out over the characters, who watch it go.
  const mid = { x: innerWidth * 0.3, y: innerHeight * 0.72 }, end = { x: innerWidth * 0.12, y: -60 }, state = { t: 0 };
  const done = () => canvas.remove();
  atEnd(done);
  gsap.to(state, {
    t: 1.75, duration: 2.3, ease: 'none', onComplete: done,
    onUpdate: () => {
      pen.clearRect(0, 0, canvas.width, canvas.height);
      for (const q of bits) {
        const k = part(state.t, q.at, q.at + 1.05);
        if (k <= 0 || k >= 1) continue;
        const e = k * k * (2.2 - 1.2 * k), u = 1 - e, wave = Math.sin(k * 7 + q.sway) * q.sway * 0.35 * Math.sin(Math.PI * k), x = u * u * q.x + 2 * u * e * mid.x + e * e * end.x + wave, y = u * u * q.y + 2 * u * e * mid.y + e * e * end.y + wave * 0.5;
        pen.globalAlpha = Math.min(1, k * 8) * (1 - part(k, 0.75, 1));
        pen.fillStyle = q.white ? '#eafcfa' : '#2cddcb';
        pen.shadowColor = '#2cddcb';
        pen.shadowBlur = 12;
        pen.beginPath();
        pen.arc(x, y, q.size, 0, 6.3);
        pen.fill();
      }
    },
  });
}
