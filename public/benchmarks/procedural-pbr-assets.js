// Deterministic, original procedural PBR canvases for the isolated GameWave engine lab.
// Textures are generated locally in-browser; no external or commercial-game assets are used.
export const PBR_TEXTURE_SIZE = 2048;
export const ENVIRONMENT_WIDTH = 2048;
export const ENVIRONMENT_HEIGHT = 1024;

const palettes = [
  { name: "midnight-metal", base: ["#101b31", "#426b9c", "#a9c9ed"], metal: 0.92, rough: 0.24 },
  { name: "warm-alloy", base: ["#332019", "#a66a36", "#edc18a"], metal: 0.78, rough: 0.38 },
  { name: "forest-composite", base: ["#102c27", "#39745b", "#a5c8a8"], metal: 0.18, rough: 0.68 },
  { name: "ceramic-carbon", base: ["#17191f", "#555d69", "#d5d9df"], metal: 0.42, rough: 0.52 }
];

function canvas(width, height) {
  const node = document.createElement("canvas");
  node.width = width; node.height = height;
  return node;
}

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeMaterialSet(palette, seed) {
  const random = seeded(seed);
  const baseColor = canvas(PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  const normal = canvas(PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  const orm = canvas(PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  const b = baseColor.getContext("2d"), n = normal.getContext("2d"), o = orm.getContext("2d");
  const gradient = b.createLinearGradient(0, 0, PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  gradient.addColorStop(0, palette.base[0]); gradient.addColorStop(.52, palette.base[1]); gradient.addColorStop(1, palette.base[2]);
  b.fillStyle = gradient; b.fillRect(0, 0, PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  b.globalAlpha = .16;
  for (let i = 0; i < 2400; i++) {
    b.fillStyle = random() > .5 ? "#ffffff" : "#000000";
    const x = random() * PBR_TEXTURE_SIZE, y = random() * PBR_TEXTURE_SIZE;
    b.fillRect(x, y, 2 + random() * 8, 1 + random() * 3);
  }
  b.globalAlpha = 1;
  n.fillStyle = "rgb(128,128,255)"; n.fillRect(0, 0, PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  n.strokeStyle = "rgba(145,145,255,.34)"; n.lineWidth = 2;
  for (let y = 0; y < PBR_TEXTURE_SIZE; y += 32) {
    n.beginPath(); n.moveTo(0, y); n.lineTo(PBR_TEXTURE_SIZE, y + 5); n.stroke();
  }
  const rough = Math.round(palette.rough * 255), metal = Math.round(palette.metal * 255);
  o.fillStyle = `rgb(255,${rough},${metal})`; o.fillRect(0, 0, PBR_TEXTURE_SIZE, PBR_TEXTURE_SIZE);
  o.globalAlpha = .12;
  for (let i = 0; i < 1800; i++) {
    const value = Math.round(180 + random() * 75);
    o.fillStyle = `rgb(255,${value},${metal})`;
    o.fillRect(random() * PBR_TEXTURE_SIZE, random() * PBR_TEXTURE_SIZE, 3, 3);
  }
  o.globalAlpha = 1;
  return { name: palette.name, baseColor, normal, orm, metallicFactor: palette.metal, roughnessFactor: palette.rough };
}

export function createProceduralPbrSets() {
  return palettes.map((palette, index) => makeMaterialSet(palette, 7301 + index * 97));
}

export function createProceduralEnvironmentMap() {
  const map = canvas(ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);
  const ctx = map.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, ENVIRONMENT_HEIGHT);
  sky.addColorStop(0, "#101c36"); sky.addColorStop(.42, "#567da2"); sky.addColorStop(.58, "#d8b98b"); sky.addColorStop(1, "#182536");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);
  const glow = ctx.createRadialGradient(ENVIRONMENT_WIDTH * .72, ENVIRONMENT_HEIGHT * .36, 8, ENVIRONMENT_WIDTH * .72, ENVIRONMENT_HEIGHT * .36, 260);
  glow.addColorStop(0, "rgba(255,235,190,.95)"); glow.addColorStop(.18, "rgba(255,196,128,.34)"); glow.addColorStop(1, "rgba(255,196,128,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);
  ctx.fillStyle = "rgba(12,24,35,.55)";
  for (let i = 0; i < 48; i++) {
    const x = i * 47, h = 70 + ((i * 37) % 180);
    ctx.fillRect(x, ENVIRONMENT_HEIGHT * .62 - h, 28 + (i % 4) * 8, h);
  }
  return map;
}
