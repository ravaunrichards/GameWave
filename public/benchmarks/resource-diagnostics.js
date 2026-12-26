export function estimateRgbaTextureBytes(width, height, count = 1) {
  if (![width, height, count].every(Number.isSafeInteger) || width < 1 || height < 1 || count < 1) {
    throw new RangeError("Texture dimensions and count must be positive safe integers");
  }
  return width * height * 4 * count;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) throw new RangeError("Byte count must be non-negative");
  const units = ["B", "KiB", "MiB", "GiB"];
  let value = bytes, unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
  return value.toFixed(unit === 0 ? 0 : 1) + " " + units[unit];
}

export function estimateCurrentPbrCanvasFootprint({
  textureSize = 2048,
  materialSets = 4,
  mapsPerSet = 3,
  environmentWidth = 2048,
  environmentHeight = 1024
} = {}) {
  const materialBytes = estimateRgbaTextureBytes(textureSize, textureSize, materialSets * mapsPerSet);
  const environmentBytes = estimateRgbaTextureBytes(environmentWidth, environmentHeight);
  return {
    materialBytes,
    environmentBytes,
    totalBytes: materialBytes + environmentBytes,
    note: "RGBA8 canvas backing estimate only; excludes mipmaps, depth/shadow buffers, geometry, driver overhead and duplicate CPU/GPU copies."
  };
}

export function attachWebGLContextDiagnostics(canvas, onStatus = () => {}) {
  if (!canvas?.addEventListener || typeof onStatus !== "function") {
    throw new TypeError("A canvas and status callback are required");
  }
  let lost = false;
  const handleLost = event => {
    event.preventDefault();
    lost = true;
    onStatus({ state: "lost", message: "WebGL context lost. Stop the benchmark and reload this page before comparing engines." });
  };
  const handleRestored = () => {
    onStatus({ state: "restored", message: "WebGL context restored by the browser. Recreate the engine from a clean page before continuing." });
  };
  canvas.addEventListener("webglcontextlost", handleLost, false);
  canvas.addEventListener("webglcontextrestored", handleRestored, false);
  return {
    get lost() { return lost; },
    dispose() {
      canvas.removeEventListener("webglcontextlost", handleLost, false);
      canvas.removeEventListener("webglcontextrestored", handleRestored, false);
    }
  };
}
