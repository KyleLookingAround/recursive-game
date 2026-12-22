// A toy of the sealed test (the audit, docs/ideas/AUDIT.md): is "when do I spend it" a choice, or is one rule always right?
// Not the game's rules: every number here is a guess, and only the shape of the answer counts.
// Orders come one after another, each calling on three of eight rooms. A room claims a score at or above its true one;
// a noisy tell hints by how much. For each order you ask for as much as you trust the weakest of the three to give:
// asking less than it can do wastes the rest, asking more costs three times what is over. A sealed test shows one
// room's true score, until that room has learned something new. You may hold two.
//   node tools/balance/sealed.ts        value of an average order: no tests = 0, every true score known = 100
let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
interface Order { size: number; rooms: number[] }
type Rule = (o: Order, doubt: number, held: number) => boolean;
const RULES: Record<string, Rule> = {
  'every order': () => true,
  'big orders': o => o.size >= 4,
  'doubted room': (_, d) => d > 0.45,
  'big and doubted': (o, d, n) => o.size * d > (n > 1 ? 0.9 : 1.8),
};
function world(rule: Rule | null, every: number, fresh: number, sizes: number[], know = false, n = 40000) {
  seed = 7; const R = Array.from({ length: 8 }, () => ({ t: 0, claim: 0, tell: 0, seen: false, left: 0 })); let held = 0, sum = 0, spent = 0;
  for (let i = 0; i < n; i++) {
    for (const r of R) if (r.left-- <= 0) { r.t = 0.5 + rnd(); const h = -0.35 * Math.log(1 - rnd()); r.claim = r.t * (1 + h); r.tell = Math.max(0, h + 0.35 * (rnd() - 0.5)); r.seen = false; r.left = fresh * (0.5 + rnd()); }
    if (i % every === 0) held = Math.min(2, held + 1);
    const o: Order = { size: sizes[Math.floor(rnd() * sizes.length)]!, rooms: [] }; while (o.rooms.length < 3) { const k = Math.floor(rnd() * 8); if (!o.rooms.includes(k)) o.rooms.push(k); }
    const guess = (r: typeof R[0]) => know || r.seen ? r.t : 0.92 * r.claim / (1 + r.tell); // trust a claim as far as its tell allows
    const worst = o.rooms.map(k => R[k]!).filter(r => !r.seen).sort((a, b) => guess(a) - guess(b))[0]; // test the unseen room the order seems to hang on
    if (rule && held > 0 && worst && rule(o, worst.tell, held)) { worst.seen = true; held--; spent++; }
    const ask = Math.min(...o.rooms.map(k => guess(R[k]!))), can = Math.min(...o.rooms.map(k => R[k]!.t));
    sum += o.size * (ask <= can ? ask : can - 3 * (ask - can));
  }
  return { v: sum / n, spent: spent / n };
}
if (import.meta.url === 'file://' + process.argv[1]) for (const [name, sizes] of [['orders alike', [3]], ['orders 1 to 8', [1, 1, 2, 2, 4, 8]]] as const)
  for (const [every, fresh] of [[1, 6], [3, 6], [6, 6], [3, 20]] as const) {
    const lo = world(null, every, fresh, [...sizes]).v, hi = world(null, every, fresh, [...sizes], true).v;
    console.log(`${name.padEnd(13)} a test every ${every} orders, a room learns every ${String(fresh).padStart(2)}: ` + Object.entries(RULES).map(([k, r]) => `${k} ${(100 * (world(r, every, fresh, [...sizes]).v - lo) / (hi - lo)).toFixed(0)}`).join(' · '));
  }
