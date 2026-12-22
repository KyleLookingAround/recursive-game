// The Node APIs these tools use beyond src/types/node.d.ts: fx.ts the hooks, off.ts the file calls.
declare module 'node:module' {
  type Loaded = { format?: string | null; source?: unknown; shortCircuit?: boolean };
  export function registerHooks(hooks: { load(url: string, context: object, next: (url: string, context: object) => Loaded): Loaded }): void;
}
declare module 'node:fs' {
  export function cpSync(from: string, to: string, options?: { recursive?: boolean }): void;
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void;
  export function symlinkSync(target: string, path: string): void;
}
