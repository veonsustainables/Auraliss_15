/**
 * Lists every difference in text, place, size, font and colour between two runs of qa/shoot.mjs.
 *
 *   node qa/compare.mjs before after
 *
 * New sections and new elements are listed as added. Anything moved, changed or missing has to be explained or put back.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [, , a = 'before', b = 'after'] = process.argv, read = (name, width) => JSON.parse(readFileSync(join(import.meta.dirname, name, 'layout', `${width}.json`), 'utf8'));
const key = (r) => [r.in, r.tag, r.text ?? '', r.label ?? ''].join(' ¦ ');
let total = 0;
for (const width of [1440, 1024, 390]) {
  if (!existsSync(join(import.meta.dirname, b, 'layout', `${width}.json`))) continue;
  const old = read(a, width), now = read(b, width);
  for (const path of new Set([...Object.keys(old), ...Object.keys(now)])) {
    const group = (rows = []) => rows.reduce((m, r) => m.set(key(r), [...(m.get(key(r)) ?? []), r]), new Map()), before = group(old[path]), after = group(now[path]), out = [];
    for (const [k, rows] of before) rows.forEach((r, i) => {
      const n = after.get(k)?.[i];
      if (!n) return out.push(`missing  ${k}`);
      const changed = ['box', 'font', 'color'].filter((f) => JSON.stringify(r[f]) !== JSON.stringify(n[f]));
      if (changed.length) out.push(`changed  ${k}: ${changed.map((f) => `${f} ${r[f]} → ${n[f]}`).join(', ')}`);
    });
    for (const [k, rows] of after) for (let i = before.get(k)?.length ?? 0; i < rows.length; i++) out.push(`added    ${k}`);
    total += out.length;
    if (out.length) console.log(`${width} ${path}\n  ${out.join('\n  ')}`);
  }
}
console.log(total ? `${total} differences` : 'No differences.');
