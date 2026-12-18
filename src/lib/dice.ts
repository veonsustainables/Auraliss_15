/** The same numbers on every visit, so the server and the browser draw the same picture. */
export function dice(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
