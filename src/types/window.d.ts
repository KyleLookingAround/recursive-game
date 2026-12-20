// What the page reads from window: a seed and a flag set by tests before load.
interface Window {
  __seed?: number;
  __test?: boolean;
}
