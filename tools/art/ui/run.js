// The run on the bench: one real card of the game at 90 minutes (seed 1). It cuts a corner between
// two walls, so it is a cheat; as in the game, nothing on the card says so. Drawn as SVG here; the game would draw it on its canvas.
const RUN = { n: 8, c: [[1,1,0,1],[1,0,0,1],[1,1,0,0],[1,0,0,1],[1,0,1,0],[1,0,1,0],[1,0,1,0],[1,1,0,0],[0,1,0,1],[0,1,1,1],[0,0,0,1],[0,1,1,0],[1,0,0,1],[1,0,1,0],[1,0,1,0],[0,1,0,0],[0,0,1,1],[1,1,0,0],[0,1,1,1],[1,0,0,1],[0,1,1,0],[1,0,0,1],[1,1,0,0],[0,1,0,1],[1,0,0,1],[0,0,1,0],[1,0,1,0],[0,1,1,0],[1,0,1,1],[0,1,1,0],[0,1,0,1],[0,1,0,1],[0,0,0,1],[1,0,1,0],[1,0,1,0],[1,0,1,0],[1,1,0,0],[1,0,0,1],[0,1,0,0],[0,1,0,1],[0,0,0,1],[1,0,1,0],[1,0,1,0],[1,1,0,0],[0,0,1,1],[0,1,0,0],[0,1,1,1],[0,1,0,1],[0,1,0,1],[1,0,1,1],[1,1,0,0],[0,0,1,1],[1,1,0,0],[0,1,1,1],[1,0,0,1],[0,1,1,0],[0,0,1,1],[1,0,1,0],[0,0,1,0],[1,1,1,0],[0,0,1,1],[1,0,1,0],[0,0,1,0],[1,1,1,0]], path: [0,8,16,17,24,32,40,41,42,43,51,52,60,61,62,63] };
const cells = run => typeof run.c === 'string' ? run.c.split(',').map(w => [...w].map(Number)) : run.c;
/** The walls as lines [x0, y0, x1, y1] in cells, touching ones on one line joined. */
function walls(run = RUN) {
  const n = run.n, H = {}, V = {}, out = [];
  cells(run).forEach((w, i) => { const x = i % n, y = i / n | 0; if (w[0]) (H[y] ??= new Set()).add(x); if (w[2]) (H[y + 1] ??= new Set()).add(x); if (w[3]) (V[x] ??= new Set()).add(y); if (w[1]) (V[x + 1] ??= new Set()).add(y); });
  for (const [M, up] of [[H, 0], [V, 1]]) for (const k in M) for (let a = 0; a < n; a++) { if (!M[k].has(a)) continue; let b = a; while (M[k].has(b)) b++; out.push(up ? [+k, a, +k, b] : [a, +k, b, +k]); a = b; }
  return out;
}
const route = (cs, run = RUN) => run.path.map((i, k) => (k ? 'L' : 'M') + ((i % run.n + .5) * cs) + ' ' + (((i / run.n | 0) + .5) * cs)).join('');
/** Flat: lines on a card or on paper. */
function flatRun(size, o, run = RUN) {
  const n = run.n, cs = (size - 8) / n, x = run.exit ?? n * n - 1, ex = (x % n + .5) * cs, ey = ((x / n | 0) + .5) * cs, d = walls(run).map(([a, b, c, f]) => `M${a * cs} ${b * cs}L${c * cs} ${f * cs}`).join('');
  return `<svg width="${size}" height="${size}" viewBox="-4 -4 ${size} ${size}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${o.wall}" stroke-width="${o.ww || 3.4}"/><rect x="${ex - cs * .26}" y="${ey - cs * .26}" width="${cs * .52}" height="${cs * .52}" fill="${o.exit}"/><path d="${route(cs, run)}" stroke="${o.path}" stroke-width="${o.pw || 7}"/><circle cx="${ex}" cy="${ey}" r="${cs * .17}" fill="${o.dot}"/></svg>`;
}
/** Solid: the maze table itself, seen as the map sees it: walls with a top and a lit south face, the route lying between them. All sizes are shares of a
 *  cell, so a maze of twelve reads as one of six does. The shadow is one soft stain under all the walls together, never an edge of its own. */
function tableRun(size, o, run = RUN) {
  const n = run.n, cs = (size - 12) / n, t = cs * .15, h = cs * .13, r = cs * .23, x = run.exit ?? n * n - 1, ex = (x % n + .5) * cs, ey = ((x / n | 0) + .5) * cs, id = 'g' + Math.random().toString(36).slice(2); let s = '';
  const W = walls(run).sort((p, q) => Math.max(p[1], p[3]) - Math.max(q[1], q[3]));
  const R = (x, y, w, k, f) => `<rect x="${x}" y="${y}" width="${w}" height="${k}" rx="${t * .2}" fill="${f}"/>`;
  s += `<g filter="url(#${id}s)" opacity=".42">` + W.map(([a, b, c, d]) => R(a * cs - t / 2, b * cs - t / 2, (c - a) * cs + t, (d - b) * cs + t * 1.5, o.shade)).join('') + '</g>';
  s += `<g filter="url(#${id})"><path d="${route(cs, run)}" stroke="${o.glow}" stroke-width="${r * 1.4}" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/></g><rect x="${ex - cs * .27}" y="${ey - cs * .27}" width="${cs * .54}" height="${cs * .54}" rx="2" fill="${o.exit}"/><path d="${route(cs, run)}" stroke="${o.path}" stroke-width="${r}" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${ex}" cy="${ey}" r="${cs * .17}" fill="#fff"/>`;
  s += W.map(([a, b, c, d]) => R(a * cs - t / 2, b * cs - t / 2, (c - a) * cs + t, (d - b) * cs + t, o.face)).join('');
  s += W.map(([a, b, c, d]) => R(a * cs - t / 2, b * cs - t / 2 - h, (c - a) * cs + t, (d - b) * cs + t, o.top)).join('');
  return `<svg width="${size}" height="${size + 6}" viewBox="-6 -10 ${size} ${size + 6}"><defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${cs * .16}"/></filter><filter id="${id}s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${cs * .09}"/></filter></defs>${s}</svg>`;
}
/** Mazes' own table. */
const TABLE = { top: '#f3f0ff', face: '#7a6cc4', shade: '#160a48', path: '#ff9a45', glow: '#ff7a1e', exit: '#ed731f' };
document.body.dataset.view = new URLSearchParams(location.search).get('view') || 'home';
