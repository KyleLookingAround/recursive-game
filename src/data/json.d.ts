// JSON content files import as unknown; src/data/content.ts checks them against types.ts and narrows them.
declare module '*.json' { const value: unknown; export default value; }
