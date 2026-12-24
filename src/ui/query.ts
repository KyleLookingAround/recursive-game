// The page's own address, for switches (`?waking`). A page in a frame has none of its own (`window.__q`, as in study.ts), and a test without a page has none at all.
export const query = new URLSearchParams((globalThis as { __q?: string }).__q ?? (typeof location === 'undefined' ? '' : location.search));
