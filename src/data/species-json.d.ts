// Keep TypeScript from inferring a literal type for the large species JSON files.
// The wave modules already narrow these imports to their record types.
declare module "./wave350-species.json" {
  const records: unknown;
  export default records;
}

declare module "./wave750-species.json" {
  const records: unknown;
  export default records;
}
