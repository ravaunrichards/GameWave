// Original, generated-in-code GLB fixture shared by both benchmark engines.
// The fixture contains no third-party game assets or external dependencies.
export function createBenchmarkGlb() {
  const bufferViews = [];
  const accessors = [];
  const binaryParts = [];
  let byteOffset = 0;
  const align4 = (value) => (value + 3) & ~3;

  function append(data, target, componentType, type, count, min, max) {
    const padding = align4(byteOffset) - byteOffset;
    if (padding) { binaryParts.push(new Uint8Array(padding)); byteOffset += padding; }
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const viewIndex = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    binaryParts.push(new Uint8Array(bytes));
    byteOffset += bytes.byteLength;
    const accessorIndex = accessors.length;
    accessors.push({ bufferView: viewIndex, componentType, count, type, ...(min ? { min } : {}), ...(max ? { max } : {}) });
    return accessorIndex;
  }

  const positions = new Float32Array([
    -0.5,-0.5,-0.5, 0.5,-0.5,-0.5, 0.5,0.5,-0.5, -0.5,0.5,-0.5,
    -0.5,-0.5,0.5, 0.5,-0.5,0.5, 0.5,0.5,0.5, -0.5,0.5,0.5
  ]);
  const indices = new Uint16Array([
    0,2,1,0,3,2, 4,5,6,4,6,7, 0,1,5,0,5,4,
    2,3,7,2,7,6, 0,4,7,0,7,3, 1,2,6,1,6,5
  ]);
  const joints = new Uint8Array([
    0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0,
    1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0
  ]);
  const weights = new Float32Array([
    1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0,
    1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0
  ]);
  const times = new Float32Array([0, 1, 2]);
  const rotations = new Float32Array([
    0,0,0,1,
    0,0,0.087156,0.996195,
    0,0,0,1
  ]);
  const inverseBindMatrices = new Float32Array([
    1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1,
    1,0,0,0, 0,1,0,0, 0,0,1,0, 0,-0.5,0,1
  ]);

  const carPosition = append(positions, 34962, 5126, "VEC3", 8, [-0.5,-0.5,-0.5], [0.5,0.5,0.5]);
  const carIndices = append(indices, 34963, 5123, "SCALAR", 36);
  const characterPosition = append(positions, 34962, 5126, "VEC3", 8, [-0.5,-0.5,-0.5], [0.5,0.5,0.5]);
  const characterIndices = append(indices, 34963, 5123, "SCALAR", 36);
  const jointAccessor = append(joints, 34962, 5121, "VEC4", 8);
  const weightAccessor = append(weights, 34962, 5126, "VEC4", 8);
  const timeAccessor = append(times, null, 5126, "SCALAR", 3, [0], [2]);
  const rotationAccessor = append(rotations, null, 5126, "VEC4", 3);
  const inverseBindAccessor = append(inverseBindMatrices, null, 5126, "MAT4", 2);

  const binLength = align4(byteOffset);
  const bin = new Uint8Array(binLength);
  let cursor = 0;
  for (const part of binaryParts) { bin.set(part, cursor); cursor += part.byteLength; }

  const gltf = {
    asset: { version: "2.0", generator: "GameWave original skinned GLB benchmark fixture" },
    scene: 0,
    scenes: [{ nodes: [0, 1, 3] }],
    nodes: [
      { name: "OriginalVehicleProxy", mesh: 0, translation: [-3, 0, 0], scale: [3.2, 0.8, 1.5] },
      { name: "SkinnedCharacterRoot", translation: [3, 0, 0], children: [2] },
      { name: "CharacterUpperJoint", translation: [0, 0.5, 0] },
      { name: "SkinnedCharacterMesh", mesh: 1, skin: 0, translation: [3, 0, 0] }
    ],
    meshes: [
      { name: "OriginalVehicleProxyMesh", primitives: [{ attributes: { POSITION: carPosition }, indices: carIndices, material: 0 }] },
      { name: "OriginalSkinnedCharacterMesh", primitives: [{ attributes: { POSITION: characterPosition, JOINTS_0: jointAccessor, WEIGHTS_0: weightAccessor }, indices: characterIndices, material: 0 }] }
    ],
    skins: [{ name: "CharacterProxySkin", inverseBindMatrices: inverseBindAccessor, skeleton: 1, joints: [1, 2] }],
    materials: [{ name: "GameWaveBenchmarkMaterial", pbrMetallicRoughness: { baseColorFactor: [0.2, 0.55, 0.92, 1], metallicFactor: 0.25, roughnessFactor: 0.55 } }],
    animations: [{
      name: "CharacterProxyTurn",
      samplers: [{ input: timeAccessor, output: rotationAccessor, interpolation: "LINEAR" }],
      channels: [{ sampler: 0, target: { node: 2, path: "rotation" } }]
    }],
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews,
    accessors
  };

  const encoder = new TextEncoder();
  const jsonBytes = encoder.encode(JSON.stringify(gltf));
  const jsonLength = align4(jsonBytes.byteLength);
  const jsonChunk = new Uint8Array(jsonLength);
  jsonChunk.fill(0x20);
  jsonChunk.set(jsonBytes);
  const totalLength = 12 + 8 + jsonLength + 8 + bin.byteLength;
  const glb = new ArrayBuffer(totalLength);
  const view = new DataView(glb);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(glb, 20, jsonLength).set(jsonChunk);
  const binHeader = 20 + jsonLength;
  view.setUint32(binHeader, bin.byteLength, true);
  view.setUint32(binHeader + 4, 0x004e4942, true);
  new Uint8Array(glb, binHeader + 8, bin.byteLength).set(bin);
  return glb;
}
