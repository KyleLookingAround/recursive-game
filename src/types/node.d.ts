// The few Node APIs the sim, the tests and tools/balance use, declared by hand so the type check needs no extra package.
declare const process: {
  argv: string[]; env: Record<string, string | undefined>;
  exitCode?: number;
  exit(code?: number): never;
  stderr: { write(text: string): boolean };
  on(event: 'message', listener: (msg: any) => void): void;
  send?(msg: unknown): boolean;
};
declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
  export function pathToFileURL(path: string): URL;
}
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readdirSync(path: string, options?: { recursive?: boolean }): string[];
  export function writeFileSync(path: string, data: string): void;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): string | undefined;
}
declare module 'node:os' {
  export function tmpdir(): string;
}
declare module 'node:crypto' {
  export function createHash(algorithm: string): { update(data: string): { digest(encoding: 'hex'): string } };
}
declare module 'node:child_process' {
  export interface ChildProcess {
    send(msg: unknown): boolean;
    on(event: 'message', listener: (msg: any) => void): this;
  }
  export function fork(modulePath: string, args?: string[]): ChildProcess;
}
declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function dirname(path: string): string;
}
declare module 'node:test' {
  export default function test(name: string, fn: () => void | Promise<void>): void;
}
declare module 'node:assert' {
  const assert: {
    ok(value: unknown, message?: string): void;
    strictEqual(actual: unknown, expected: unknown, message?: string): void;
    deepStrictEqual(actual: unknown, expected: unknown, message?: string): void;
  };
  export default assert;
}
