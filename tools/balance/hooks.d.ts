// The one Node API fx.ts uses beyond src/types/node.d.ts.
declare module 'node:module' {
  type Loaded = { format?: string | null; source?: unknown; shortCircuit?: boolean };
  export function registerHooks(hooks: { load(url: string, context: object, next: (url: string, context: object) => Loaded): Loaded }): void;
}
