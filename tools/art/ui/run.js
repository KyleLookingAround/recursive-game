// The run on the bench: one real card of the game at 90 minutes (seed 1), the same in all three directions. It cuts a corner between
// two walls, so it is a cheat; as in the game, nothing on the card says so. Drawn as SVG here; the game would draw it on its canvas.
const RUN = { n: 8, c: [[1,1,0,1],[1,0,0,1],[1,1,0,0],[1,0,0,1],[1,0,1,0],[1,0,1,0],[1,0,1,0],[1,1,0,0],[0,1,0,1],[0,1,1,1],[0,0,0,1],[0,1,1,0],[1,0,0,1],[1,0,1,0],[1,0,1,0],[0,1,0,0],[0,0,1,1],[1,1,0,0],[0,1,1,1],[1,0,0,1],[0,1,1,0],[1,0,0,1],[1,1,0,0],[0,1,0,1],[1,0,0,1],[0,0,1,0],[1,0,1,0],[0,1,1,0],[1,0,1,1],[0,1,1,0],[0,1,0,1],[0,1,0,1],[0,0,0,1],[1,0,1,0],[1,0,1,0],[1,0,1,0],[1,1,0,0],[1,0,0,1],[0,1,0,0],[0,1,0,1],[0,0,0,1],[1,0,1,0],[1,0,1,0],[1,1,0,0],[0,0,1,1],[0,1,0,0],[0,1,1,1],[0,1,0,1],[0,1,0,1],[1,0,1,1],[1,1,0,0],[0,0,1,1],[1,1,0,0],[0,1,1,1],[1,0,0,1],[0,1,1,0],[0,0,1,1],[1,0,1,0],[0,0,1,0],[1,1,1,0],[0,0,1,1],[1,0,1,0],[0,0,1,0],[1,1,1,0]], path: [0,8,16,17,24,32,40,41,42,43,51,52,60,61,62,63] };
/** The walls as lines [x0, y0, x1, y1] in cells, touching ones on one line joined. */
function walls() {
  const n = RUN.n, H = {}, V = {}, out = [];
  RUN.c.forEach((w, i) => { const x = i % n, y = i / n | 0; if (w[0]) (H[y] ??= new Set()).add(x); if (w[2]) (H[y + 1] ??= new Set()).add(x); if (w[3]) (V[x] ??= new Set()).add(y); if (w[1]) (V[x + 1] ??= new Set()).add(y); });
  for (const [M, up] of [[H, 0], [V, 1]]) for (const k in M) for (let a = 0; a < n; a++) { if (!M[k].has(a)) continue; let b = a; while (M[k].has(b)) b++; out.push(up ? [+k, a, +k, b] : [a, +k, b, +k]); a = b; }
  return out;
}
const route = cs => RUN.path.map((i, k) => (k ? 'L' : 'M') + ((i % 8 + .5) * cs) + ' ' + (((i / 8 | 0) + .5) * cs)).join('');
/** Flat: lines on a card or on paper. */
function flatRun(size, o) {
  const cs = (size - 8) / 8, e = 7.5 * cs, d = walls().map(([a, b, c, f]) => `M${a * cs} ${b * cs}L${c * cs} ${f * cs}`).join('');
  return `<svg width="${size}" height="${size}" viewBox="-4 -4 ${size} ${size}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${o.wall}" stroke-width="${o.ww || 3.4}"/><rect x="${e - cs * .26}" y="${e - cs * .26}" width="${cs * .52}" height="${cs * .52}" fill="${o.exit}"/><path d="${route(cs)}" stroke="${o.path}" stroke-width="${o.pw || 7}"/><circle cx="${e}" cy="${e}" r="${cs * .17}" fill="${o.dot}"/></svg>`;
}
/** Solid: the maze table itself, seen as the map sees it: walls with a top and a lit south face, the route lying between them. */
function tableRun(size, o) {
  const cs = (size - 12) / 8, t = 6, h = 6, e = 7.5 * cs; let s = '';
  const W = walls().sort((p, q) => Math.max(p[1], p[3]) - Math.max(q[1], q[3]));
  const R = (x, y, w, k, f) => `<rect x="${x}" y="${y}" width="${w}" height="${k}" rx="1.5" fill="${f}"/>`;
  s += W.map(([a, b, c, d]) => R(a * cs - t / 2 + 3, b * cs - t / 2 + 4, (c - a) * cs + t, (d - b) * cs + t + 3, o.shade)).join('');
  s += `<g filter="url(#gl)"><path d="${route(cs)}" stroke="${o.glow}" stroke-width="13" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/></g><rect x="${e - 10}" y="${e - 10}" width="20" height="20" rx="2" fill="${o.exit}"/><path d="${route(cs)}" stroke="${o.path}" stroke-width="9" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${e}" cy="${e}" r="6.5" fill="#fff"/>`;
  s += W.map(([a, b, c, d]) => R(a * cs - t / 2, b * cs - t / 2, (c - a) * cs + t, (d - b) * cs + t, o.face)).join('');
  s += W.map(([a, b, c, d]) => R(a * cs - t / 2, b * cs - t / 2 - h, (c - a) * cs + t, (d - b) * cs + t, o.top)).join('');
  return `<svg width="${size}" height="${size + 6}" viewBox="-6 -10 ${size} ${size + 6}"><defs><filter id="gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>${s}</svg>`;
}
/** Runs judged and slipping by, as the game draws them now: twenty sheets, 58% of them on the desk, the rest falling off its end. */
function papersRow(w, o) {
  const n = 20, k = 12, g = w / n; let s = '';
  for (let i = 0; i < n; i++) { const x = i * g + 2, ok = i < k, y = ok ? 4 : 7 + (i % 3) * 2; s += `<g transform="translate(${x} ${y}) rotate(${ok ? 0 : 14 + (i * 37 % 22)})"><path d="M0 0H7L10.5 3.5V15H0Z" fill="${ok ? o.on : o.offFill || 'none'}" stroke="${ok ? o.edge || o.on : o.off}" stroke-width="1.3"/></g>`; }
  return `<svg width="${w}" height="30" viewBox="0 0 ${w} 30">${s}<path d="M0 21.5H${k * g}" stroke="${o.on2 || o.on}" stroke-width="2"/></svg>`;
}
document.body.dataset.view = new URLSearchParams(location.search).get('view') || 'home';
