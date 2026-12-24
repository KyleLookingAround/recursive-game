// Load the rules with some numbers changed, without touching src/sim/.
// A variant is a text-patched copy of src/sim/logic.ts (plus the files of src/sim/ that import it or are imported by it) in a temp folder, imported fresh.
// With no knobs, the real modules are imported, so results match `node src/sim/sim.ts` exactly.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export type Knobs = Record<string, number>;
type Patch = { find: RegExp; to: (v: number) => string; help: string; def: number };
const res = (key: string, def: number, help: string): Patch => ({ find: new RegExp('\\b' + key + ': [\\d.]+'), to: v => key + ': ' + v, help, def });

/** Every number the balance search can turn. Each patch must match exactly once. */
export const KNOBS: Record<string, Patch> = {
  csBase: { find: /Math\.pow\(15, k\)/, to: v => `Math.pow(${v}, k)`, help: 'per-room cost growth (researchers, agents, desks, automation)', def: 15 },
  autoBase: { find: /AUTO\[x\.auto\]\.cost \* CS\(x\.k\)/, to: v => `AUTO[x.auto].cost * Math.pow(${v}, x.k)`, help: 'per-room growth of automation costs only', def: 15 },
  valBase: { find: /Math\.pow\(5, k\)/, to: v => `Math.pow(${v}, k)`, help: 'per-room income growth', def: 5 },
  buildBase: { find: /50 \* Math\.pow\(40, k - 1\)/, to: v => `50 * Math.pow(${v}, k - 1)`, help: 'cost growth to build the next room', def: 40 },
  botJ: { find: /BOT_J = 0\.6/, to: v => `BOT_J = ${v}`, help: 'runs judged per automated grader', def: 0.6 },
  botCostG: { find: /bigPow\(1\.16, s\.bots \|\| 0\)/, to: v => `bigPow(${v}, s.bots || 0)`, help: 'cost growth per automated grader', def: 1.16 },
  graderJ: { find: /s\.graders \* 0\.8 \* buffed/, to: v => `s.graders * ${v} * buffed`, help: 'runs judged per human grader', def: 0.8 },
  tierJ: { find: /Math\.pow\(1\.7, s\.tier\)/, to: v => `Math.pow(${v}, s.tier)`, help: 'judging speed per verifier tier', def: 1.7 },
  // judging that grows with the GPU generation (a late-game lever; 1 = off)
  botGpu: { find: /BOT_GPU = [\d.]+/, to: v => `BOT_GPU = ${v}`, help: 'automated graders judge ×v per GPU generation (1 = off)', def: 1.15 },
  // what the break room does, each at its value without the room (ban.ts --worth turns the three together)
  morale: { find: /MORALE = [\d.]+/, to: v => `MORALE = ${v}`, help: 'staff work ×v with a break room (1 = no use)', def: 1.25 },
  breakRest: res('rest', 2.5, 'tiredness wears off ×v faster with a break room (1 = no use)'),
  mentoring: { find: /mentoring: 0\.05, mentoringMax: 0\.5/, to: v => `mentoring: ${v}, mentoringMax: ${v * 10}`, help: 'hand runs per researcher mentoring, which needs a break room (0 = no use)', def: 0.05 },
  publicTB: res('publicTB', 3, 'free public data, TB/s'),
  curatorTB: res('curatorTB', 3, 'data per curator, TB/s'),
  licTB: res('licTB', 16, 'first licensed set, TB/s'),
  gridMW: res('gridMW', 30, 'grid energy, MW'),
  genMW: res('genMW', 30, 'energy per generator, MW'),
  mainsL: res('mainsL', 18, 'mains water, L/s'),
  chillerL: res('chillerL', 20, 'water per chiller, L/s'),
  dBuffer: res('storeSec', 600, 'data storage, in seconds of supply'),
  // new-room catch-up: a room behind the leader trains ×(1 + v·log10(leader/T)); 0 = today
  catchup: { find: /D\.g = \(x\.auto >= 2 \? 3 : 1\)/, to: v => `D.g = (1 + ${v} * Math.max(0, Math.max(...s.st.filter(y => y.built).map(y => y.T.add(1).log10())) - x.T.add(1).log10())) * (x.auto >= 2 ? 3 : 1)`, help: 'catch-up for rooms behind the leader (0 = today)', def: 0 },
};

const cache = new Map<string, Promise<{ L: typeof import('../../src/sim/logic.ts'); S: typeof import('../../src/sim/sim.ts') }>>();
/** Import logic + sim with the given knobs applied. Knobs equal to their default are ignored. */
export function load(knobs: Knobs = {}) {
  const used = Object.entries(knobs).filter(([k, v]) => { if (!KNOBS[k]) throw new Error('unknown knob ' + k); return v !== KNOBS[k].def; }).sort();
  const key = JSON.stringify(used);
  if (!cache.has(key)) cache.set(key, (async () => {
    if (!used.length) return { L: await import('../../src/sim/logic.ts'), S: await import('../../src/sim/sim.ts') };
    let src = readFileSync(join(ROOT, 'src/sim/logic.ts'), 'utf8');
    for (const [k, v] of used) { const p = KNOBS[k], n = src.match(new RegExp(p.find.source, 'g'))?.length || 0;
      if (n !== 1) throw new Error(`knob ${k}: pattern matched ${n} times in logic.ts (rules changed? update tools/balance/variant.ts)`);
      src = src.replace(p.find, p.to(v)); }
    const dir = join(tmpdir(), 'recursive-balance', createHash('sha1').update(key + src).digest('hex').slice(0, 12));
    mkdirSync(dir, { recursive: true });
    // the copies use the real num.ts, so there is one Decimal class (and break_infinity.js resolves from the repo),
    // and the real src/data/ modules (the rooms from content/rooms.json, their types)
    const num = (code: string) => code.replaceAll("from './num.ts'", "from '" + pathToFileURL(join(ROOT, 'src/sim/num.ts')).href + "'")
      .replace(/from '\.\.\/data\/([\w.]+)'/g, (_, f: string) => "from '" + pathToFileURL(join(ROOT, 'src/data', f)).href + "'");
    writeFileSync(join(dir, 'logic.ts'), num(src));
    writeFileSync(join(dir, 'sim.ts'), num(readFileSync(join(ROOT, 'src/sim/sim.ts'), 'utf8')));
    writeFileSync(join(dir, 'acts.ts'), num(readFileSync(join(ROOT, 'src/sim/acts.ts'), 'utf8'))); // sim.ts imports it; it reads the patched logic.ts
    writeFileSync(join(dir, 'cards.ts'), num(readFileSync(join(ROOT, 'src/sim/cards.ts'), 'utf8'))); // sim.ts imports it (the bench's draw); it reads only the rooms
    writeFileSync(join(dir, 'exam.ts'), num(readFileSync(join(ROOT, 'src/sim/exam.ts'), 'utf8'))); // logic.ts and cards.ts import it (the exams, and Mazes' job)
    writeFileSync(join(dir, 'workshop.ts'), num(readFileSync(join(ROOT, 'src/sim/workshop.ts'), 'utf8'))); // logic.ts and sim.ts import it (the robots)
    writeFileSync(join(dir, 'waking.ts'), num(readFileSync(join(ROOT, 'src/sim/waking.ts'), 'utf8'))); // exam.ts imports it (what each room let through)
    writeFileSync(join(dir, 'trick.ts'), num(readFileSync(join(ROOT, 'src/sim/trick.ts'), 'utf8'))); // logic.ts, cards' dealers and triggers.ts import it (Mazes learns from being caught)
    writeFileSync(join(dir, 'rounds.ts'), readFileSync(join(ROOT, 'src/sim/rounds.ts'), 'utf8')); // logic.ts and sim.ts import it (types only from logic.ts)
    return { L: await import(pathToFileURL(join(dir, 'logic.ts')).href), S: await import(pathToFileURL(join(dir, 'sim.ts')).href) };
  })());
  return cache.get(key)!;
}
