const STARFIELD_SEED = 0xb107a9;
const STAR_COUNT = 168;
const STARFIELD_SIZE = 1024;

let cachedDataUrl: string | null = null;

function mulberry32(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Star = {
  x: number;
  y: number;
  radius: number;
  tint: "cool" | "warm";
  alpha: number;
};

export function buildStarfield(seed = STARFIELD_SEED, count = STAR_COUNT): Star[] {
  const random = mulberry32(seed);
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: random(),
      y: random(),
      radius: 0.6 + random() * 0.8,
      tint: random() > 0.78 ? "warm" : "cool",
      alpha: 0.28 + random() * 0.5,
    });
  }
  return stars;
}

export function getStarfieldDataUrl(): string | null {
  if (typeof document === "undefined") return null;
  if (cachedDataUrl) return cachedDataUrl;

  const canvas = document.createElement("canvas");
  canvas.width = STARFIELD_SIZE;
  canvas.height = STARFIELD_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#00000f";
  ctx.fillRect(0, 0, STARFIELD_SIZE, STARFIELD_SIZE);

  for (const star of buildStarfield()) {
    ctx.beginPath();
    ctx.fillStyle =
      star.tint === "warm"
        ? `rgba(232, 206, 150, ${star.alpha})`
        : `rgba(226, 236, 255, ${star.alpha})`;
    ctx.arc(star.x * STARFIELD_SIZE, star.y * STARFIELD_SIZE, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedDataUrl = canvas.toDataURL("image/png");
  return cachedDataUrl;
}
