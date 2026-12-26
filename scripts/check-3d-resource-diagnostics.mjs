import assert from "node:assert/strict";
import { estimateRgbaTextureBytes, formatBytes, estimateCurrentPbrCanvasFootprint, attachWebGLContextDiagnostics } from "../public/benchmarks/resource-diagnostics.js";

assert.equal(estimateRgbaTextureBytes(2048, 2048), 16_777_216);
assert.equal(formatBytes(16_777_216), "16.0 MiB");
const footprint = estimateCurrentPbrCanvasFootprint();
assert.equal(footprint.materialBytes, 201_326_592);
assert.equal(footprint.environmentBytes, 8_388_608);
assert.equal(footprint.totalBytes, 209_715_200);
assert.match(footprint.note, /excludes mipmaps/);

class FakeCanvas {
  listeners = new Map();
  addEventListener(name, fn) { this.listeners.set(name, fn); }
  removeEventListener(name) { this.listeners.delete(name); }
  emit(name) {
    let prevented = false;
    this.listeners.get(name)?.({ preventDefault() { prevented = true; } });
    return prevented;
  }
}
const canvas = new FakeCanvas(), events = [];
const diagnostics = attachWebGLContextDiagnostics(canvas, event => events.push(event));
assert.equal(canvas.emit("webglcontextlost"), true, "Context loss must call preventDefault so browser restoration remains possible");
assert.equal(diagnostics.lost, true);
assert.equal(events[0].state, "lost");
canvas.emit("webglcontextrestored");
assert.equal(events[1].state, "restored");
diagnostics.dispose();
assert.equal(canvas.listeners.size, 0, "Diagnostics listeners must be removable");
console.log("PASS: benchmark texture-memory estimate and WebGL context-loss diagnostics.");
