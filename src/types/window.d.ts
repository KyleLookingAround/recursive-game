// What the page reads from window: a seed and a flag set by tests before load, and the chat host's hot-reload hooks.
interface HotData { s?: import('../sim/logic.ts').State; ui?: Partial<import('../ui/state.ts').UiState>; }
interface Window {
  __seed?: number;
  __test?: boolean;
  claude?: { hot?: { data?: HotData; snapshot(f: () => unknown): void } };
}
