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

declare module "./species-ids.json" {
  const ids: unknown;
  export default ids;
}

declare module "./wave350-ids.json" {
  const ids: unknown;
  export default ids;
}

declare module "./wave750-ids.json" {
  const ids: unknown;
  export default ids;
}

declare module "./wave350-why-here.json" {
  const drivers: unknown;
  export default drivers;
}

declare module "./wave750-why-here.json" {
  const drivers: unknown;
  export default drivers;
}

declare module "./cousins-species.json" {
  const records: unknown;
  export default records;
}

declare module "./liveCousinsSchedule.json" {
  const days: unknown;
  export default days;
}

declare module "./liveConnectionsSchedule.json" {
  const days: unknown;
  export default days;
}

declare module "./wave4-biomes.json" {
  const biomes: unknown;
  export default biomes;
}

declare module "./wave5-biomes.json" {
  const biomes: unknown;
  export default biomes;
}

declare module "./wave6-biomes.json" {
  const biomes: unknown;
  export default biomes;
}

declare module "./wave13-biomes.json" {
  const biomes: unknown;
  export default biomes;
}

declare module "./wave350-biomes.json" {
  const biomes: unknown;
  export default biomes;
}

declare module "./wave750-biomes.json" {
  const biomes: unknown;
  export default biomes;
}

declare module "./wave350-photo-framing.json" {
  const framing: unknown;
  export default framing;
}

declare module "./wave750-photo-framing.json" {
  const framing: unknown;
  export default framing;
}
