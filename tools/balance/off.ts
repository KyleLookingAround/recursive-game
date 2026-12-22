// Switch one system of the rules off and see what the run loses (the audit, docs/ideas/AUDIT.md). A switch is a
// text patch on a copy of src/sim/logic.ts in a temp folder, or something this player never does. src/ is untouched.
//   node tools/balance/off.ts casual|active none,leak,autoFirst,... [--seed N] [--shop sim|manager]   (scrapeOnly+messyBite: a player on changed rules)
// Prints a line for each: minutes to capability 1e4, 1e6 and 1e9, to the Machine and to the ending; honesty; rooms graduated.
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type * as LT from '../../src/sim/logic.ts';
import type * as MT from './memo.ts';
import type * as ST from '../../src/sim/sim.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
type Patch = [RegExp, string];
/** Every patch must match exactly once, so a change of the rules stops the tool instead of measuring nothing. */
export const OFF: Record<string, Patch[]> = {
  none: [],
  pressure: [[/D\.fair = D\.S \/ \(D\.S \+ D\.pressure\); D\.f/, 'D.pressure = 0; D.fair = D.S / (D.S + D.pressure); D.f']], // no cheating at all (collapse can still add to nothing)
  mess: [[/1 \+ 0\.8 \* G\.mess/, '1'], [/mess: 1, over/, 'mess: 0, over']],
  clean: [[/G\.clean = Math\.min/, 'G.clean = 0 * Math.min']],
  collapse: [[/G\.collapse = s\.machine \? 0 :/, 'G.collapse = 1 ? 0 :']],
  data: [[/G\.dataEff = /, 'G.dataEff = 1 ? 1 : ']],
  power: [[/G\.powerEff = G\.eDemand > 0/, 'G.powerEff = 0 > 1']],
  water: [[/G\.coolEff = G\.wDemand > 0/, 'G.coolEff = 0 > 1']],
  leak: [[/const leakOn = !!s\.rv\.evals;/, 'const leakOn = false;']],
  leakGate: [[/const leak = !done && !queued && lk >= EVALS\.warn;/, 'const leak = false;']], // sets leak, but hold no graduation
  leakRecord: [[/rec: 0\.5, cost/, 'rec: 0, cost']], // sets leak and hold graduations, but the record ignores them
  labels: [[/D\.labelMult = 1 \+ 0\.15/, 'D.labelMult = 1 + 0']],
  tired: [[/work: 0\.6 \}/, 'work: 1 }']],
  grounding: [[/if \(s\.R >= G\.rsiNeed\)/, 'if (1)']], // the Machine never runs short of grounding
  noGrounding: [[/if \(s\.R >= G\.rsiNeed\)/, 'if (0)']], // and it never has any
  transfer: [[/G\.transfer = 1 \+ 0\.2 \*/, 'G.transfer = 1 + 0 *']],
  roomLoops: [[/const dl = G\.loops = s\.st\.map\(loopDepth\)/, 'const dl = (G.loops = s.st.map(loopDepth)).map(() => 0)'], [/const db = \(k: number\) => gr\(k\) \? LOOP\.max : dl\[k\]/, 'const db = (k: number) => dl[k]']],
  staffFx: [[/insight: 0\.02, clean: 0\.5, steer: 0\.03/, 'insight: 0, clean: 0, steer: 0']],
  roles: [[/grading: 0\.5, redteam: 0\.02, redteamMax: 0\.2, evals: 0\.05, evalsMax: 0\.5, curating: 0\.5, interp: 0\.05, mentoring: 0\.05, mentoringMax: 0\.5, watching: 0\.02/, 'grading: 0, redteam: 0, redteamMax: 0.2, evals: 0, evalsMax: 0.5, curating: 0, interp: 0, mentoring: 0, mentoringMax: 0.5, watching: 0']],
  break: [[/export const MORALE = 1\.25/, 'export const MORALE = 1']],
  weather: [[/WEATHER\.heatChill \* wx\.heat/, '0']],
  // the owner's messy start: the free public feed is scraped until curators clean it. x: the share of it that is messy
  messyStart: [[/G\.mess = G\.crawlTB \/ G\.dSupply;/, 'G.mess = (G.crawlTB + RES.publicTB * Math.max(0, 1 - 0.1 * (s.curators || 0))) / G.dSupply;']],
  messyBite: [[/G\.mess = G\.crawlTB \/ G\.dSupply;/, 'G.mess = (G.crawlTB + RES.publicTB * Math.max(0, 1 - 0.1 * (s.curators || 0))) / G.dSupply;'], [/1 \+ 0\.8 \* G\.mess/, '1 + 3 * G.mess']],
  // a missing link tried: a loop learns only from what is judged. A lab that judges nothing keeps 40% of its self-improvement
  loopJudged: [[/const self = x\.T\.mul\(D\.selfRate\), all/, 'D.selfRate *= 0.4 + 0.6 * D.judged / D.gen; const self = x.T.mul(D.selfRate), all']],
  // another: a room's loop learns from your calls in it too (its labels: +1 a right call, -2 a wrong one)
  benchLoop: [[/const self = x\.T\.mul\(D\.selfRate\), all/, 'D.selfRate *= 0.7 + 0.3 * D.labelMult; const self = x.T.mul(D.selfRate), all']],
};
/** What the player never does, or does without: the bench past the first 4 minutes, graduating, picking sets, routine buys after a minute. */
const PLAYER = ['bench', 'grads', 'picks', 'supplies100', 'routine100', 'routine160'];
/** Purchases this player never makes: 'cleanOnly' never scrapes, 'scrapeOnly' never pays for clean data or curators. Add '+messyBite' to try either on those rules. */
const NEVER: Record<string, string[]> = { cleanOnly: ['crawler'], scrapeOnly: ['license', 'curators'], noExperts: ['experts'] };
/** Which big buy this player wants first: its price counts for a tenth in the shopper's order ('order' is that shopper with no favourite). */
const ORDER: Record<string, string[]> = { order: [], tierFirst: ['tier'], gpuFirst: ['gpu'], plotFirst: ['build'], autoFirst: ['auto'], staffFirst: ['res', 'desks', 'graders'] };

/** The rules with one switch thrown. `tag` must be new for every run: Node keeps a module by its path, so a second run in the same
 *  folder would get the first one's copy, with whatever that run had switched off still off. */
export async function load(name: string, tag = '') {
  const dir = join(tmpdir(), 'recursive-off', name + '-' + tag);
  rmSync(dir, { recursive: true, force: true });
  for (const d of ['src/sim', 'src/data', 'content', 'tools/balance']) { mkdirSync(join(dir, d), { recursive: true }); cpSync(join(ROOT, d), join(dir, d), { recursive: true }); }
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules')); writeFileSync(join(dir, 'package.json'), readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const f = join(dir, 'src/sim/logic.ts'); let src = readFileSync(f, 'utf8');
  for (const [find, to] of OFF[name] || []) { const n = src.match(new RegExp(find.source, 'g'))?.length || 0; if (n !== 1) throw new Error(`${name}: ${find} matched ${n} times`); src = src.replace(find, to); }
  writeFileSync(f, src);
  const at = (p: string) => import(pathToFileURL(join(dir, p)).href);
  return { L: await at('src/sim/logic.ts') as typeof LT, S: await at('src/sim/sim.ts') as typeof ST, M: await at('tools/balance/memo.ts') as typeof MT, done: () => rmSync(dir, { recursive: true, force: true }) };
}
export const MARKS = [4, 6, 9];
if (import.meta.url === 'file://' + process.argv[1]) {
  const a = process.argv.slice(2), opt = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1]! : d; };
  const who = a[0]!, seed = +opt('--seed', '1'), shop = opt('--shop', 'sim');
  for (const label of a[1]!.split(',')) {
    const [name, rules] = label.split('+') as [string, string?];
    if (!OFF[name] && !NEVER[name] && !ORDER[name] && !PLAYER.includes(name)) throw new Error('no switch ' + name);
    const { L, S, M, done } = await load(rules || name, who + seed + label), sh = ORDER[name] ? M.weighted(Object.fromEntries(ORDER[name].map(id => [id, 0.1]))) : M.shopper(shop), at: (number | null)[] = MARKS.map(() => null);
    if (name === 'bench') S.PROFILES[who]!.bench = 0;
    for (const id of NEVER[name] || []) L.BUY[id]!.ok = () => false;
    const hold = { grads: name === 'grads', picks: name === 'picks' };
    const m = /^(supplies|routine)(\d+)$/.exec(name);
    if (m) { // after that minute, what the player used to buy each visit is never bought again
      const ids = m[1] === 'supplies' ? ['racks', 'engineers', 'serverRoom', 'gpu', 'gens', 'powerRoom', 'chillers', 'coolRoom', 'recyc', 'curators', 'license', 'dataRoom', 'crawler'] : Object.keys(L.BUY).filter(id => !L.BUY[id]!.era && id !== 'improve');
      for (const id of ids) { const u = L.BUY[id]!, ok = u.ok; u.ok = (s, x) => s.t < +m[2]! * 60 && ok(s, x); } }
    const r = M.playOn(who, sh, L.newState(0, seed), { hold, each: s => { const lg = L.totT(s).log10(); MARKS.forEach((v, i) => { if (at[i] == null && lg >= v) at[i] = s.t / 60; }); } });
    console.log(`${who} ${seed} ${label.padEnd(20)} 1e4 ${at[0]?.toFixed(1)} 1e6 ${at[1]?.toFixed(1)} 1e9 ${at[2]?.toFixed(1)} machine ${r.machine.toFixed(1)} end ${r.end.toFixed(1)} honesty ${r.hon.toFixed(1)} ${r.ending} rooms out ${r.grads}`);
    done();
  }
}
