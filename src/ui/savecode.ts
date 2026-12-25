// Save export and import as a text string (architecture decision 6): backups, moving devices, test fixtures.
// A code is "RCS1." + base64url(JSON of {s, ui}) + "." + an 8-digit checksum, so a paste that lost characters is
// refused instead of loading half a lab. Import also takes the raw JSON a fixture save holds ({"s": ...}).
// Pure: no DOM, so the Node tests load it directly.
// Covers: src/ui/savecode.ts, src/ui/state.ts (the same loader), tests/savecode.test.ts
import { OLDEST_SAVE, newState, tick, upgrade } from '../sim/logic.ts';
import type { State } from '../sim/logic.ts';
import { isFiniteNum } from '../sim/num.ts';

/** The oldest save version that still loads (the rules' OLDEST_SAVE); an older one starts a fresh game on this device.
 *  The newest is whatever newState() writes. */
export const MIN_VER = OLDEST_SAVE;
const PREFIX = 'RCS1';

/** What a save holds besides the state: the UI's own bits (bench open, lab notes seen, the bank, read by bank.ts readBank, an ending still to show). */
const isNext = (q: unknown) => typeof q === 'string' && /^(machine|era[1-9])$/.test(q);
export interface SaveUi { open?: boolean; notes?: { k: string; t: number }[]; bank?: unknown; due?: string; next?: string[]; map?: string; }
export interface SaveData { s: State; ui: SaveUi; }
/** err: an exception from the game's own code (upgrade, tick) on a save that passed every other check; the page reports it. */
export type Decoded = { ok: true; save: SaveData } | { ok: false; why: string; err?: unknown };

function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
function toB64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64(code: string): string {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
}

/** The compact text for a save. Events are transient and never travel. */
export function encodeSave(s: State, ui: SaveUi): string {
  const body = toB64(JSON.stringify({ s: Object.assign({}, s, { events: [] }), ui }));
  return PREFIX + '.' + body + '.' + hash(body);
}

/**
 * Bring a parsed save up to the current version, the way the page does on load, or say why it can't.
 * The state must come from a released version (MIN_VER up to newState().ver), pass upgrade(), and play a
 * second without anything turning into a non-number.
 */
export function loadSave(o: unknown): Decoded {
  const raw = o as { s?: Partial<State>; ui?: SaveUi } | null;
  if (!raw || typeof raw !== 'object' || !raw.s || typeof raw.s !== 'object') return { ok: false, why: 'That text doesn\'t hold a lab.' };
  const ver = raw.s.ver, now = newState(0, 1).ver;
  if (typeof ver !== 'number' || ver < MIN_VER) return { ok: false, why: 'That save is from a version too old to read.' };
  if (ver > now) return { ok: false, why: 'That save is from a newer version of the game. Update the game and try again.' };
  try {
    const s = upgrade(Object.assign(newState(typeof raw.s.gen === 'number' ? raw.s.gen : 0), raw.s) as State);
    s.events = [];
    if (!Array.isArray(s.st) || !Number.isFinite(s.t) || !isFiniteNum(s.c)) throw new Error('bad shape');
    const trial = upgrade(JSON.parse(JSON.stringify(s)) as State); // big numbers come back as strings until upgrade() revives them
    tick(trial, 1);
    if (!Number.isFinite(trial.t) || !isFiniteNum(trial.c)) throw new Error('does not play');
    const ui: SaveUi = raw.ui && typeof raw.ui === 'object' ? raw.ui : {};
    return { ok: true, save: { s, ui: { open: ui.open !== false, notes: Array.isArray(ui.notes) ? ui.notes.filter(n => n && typeof n.k === 'string' && Number.isFinite(n.t)) : [], bank: ui.bank, ...(ui.map === 'river' ? { map: 'river' } : {}), ...(ui.due === 'honest' || ui.due === 'mostly' || ui.due === 'fooled' ? { due: ui.due } : {}), ...(Array.isArray(ui.next) && ui.next.some(isNext) ? { next: ui.next.filter(isNext) } : {}) } } };
  } catch (err) {
    return { ok: false, why: 'That save is damaged and can\'t be loaded.', err };
  }
}

/** Read a pasted code (or a fixture's raw JSON). Whitespace from line wrapping is ignored. */
export function decodeSave(text: string): Decoded {
  const t = String(text || '').trim();
  if (!t) return { ok: false, why: 'Paste a save code first.' };
  if (t[0] === '{') {
    let raw: unknown; try { raw = JSON.parse(t); } catch { return { ok: false, why: 'That text isn\'t a save code.' }; } // the player's paste, not game code
    return loadSave(raw);
  }
  const parts = t.replace(/\s+/g, '').split('.');
  if (parts[0] !== PREFIX || parts.length !== 3) return { ok: false, why: 'That text isn\'t a save code. Codes start with ' + PREFIX + '.' };
  if (hash(parts[1]) !== parts[2]) return { ok: false, why: 'Part of that code is missing or changed. Copy all of it again.' };
  let raw: unknown; try { raw = JSON.parse(fromB64(parts[1])); } catch { return { ok: false, why: 'That save is damaged and can\'t be loaded.' }; }
  return loadSave(raw);
}
