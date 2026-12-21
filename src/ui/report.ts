// Caught errors in game code. Every catch around game code calls reportErr(), which logs the error once with
// console.error, and the browser checks fail on any console error (test.py, tests/ui_check.py, tools/golden.py).
// A catch stays silent only around a browser feature that may be missing or refused: vibrate, the clipboard,
// storage, service workers, pointer capture, font loading, the clock.
// Covers: src/ui/report.ts
export const errSeen: Record<string, number> = {};
/** Log a caught error once per message. */
export function reportErr(err: unknown) { const m = String(err && (err as Error).message || err); if (errSeen[m]) return; errSeen[m] = 1; console.error(err); }
