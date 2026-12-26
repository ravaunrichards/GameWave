// Deterministic, original production-scale geometry fixture for the isolated engine lab.
// This is procedural benchmark geometry, not commercial-game content or finished game art.
export const VEHICLE_TRIANGLE_COUNT = 50240;
export const CHARACTER_TRIANGLE_COUNT = 20000;

export function createProductionBenchmarkGlb() {
  const views = [], accessors = [], chunks = [];
  let offset = 0;
  const align = n => (n + 3) & ~3;
  function add(array, target, componentType, type, count, min, max) {
    const pad = align(offset) - offset;
    if (pad) { chunks.push(new Uint8Array(pad)); offset += pad; }
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const view = views.length;
    views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    chunks.push(new Uint8Array(bytes)); offset += bytes.byteLength;
    const index = accessors.length;
    accessors.push({ bufferView: view, componentType, count, type, ...(min ? { min } : {}), ...(max ? { max } : {}) });
    return index;
  }
  function ellipsoid(segments, rings, radii, skinned = false) {
    const vertexCount = (segments + 1) * (rings + 1);
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const joints = skinned ? new Uint8Array(vertexCount * 4) : null;
    const weights = skinned ? new Float32Array(vertexCount * 4) : null;
    let p = 0, uv = 0;
    for (let y = 0; y <= rings; y++) {
      const v = y / rings, phi = v * Math.PI;
      for (let x = 0; x <= segments; x++) {
        const u = x / segments, theta = u * Math.PI * 2;
        const nx = Math.sin(phi) * Math.cos(theta), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(theta);
        positions[p] = nx * radii[0]; normals[p++] = nx / radii[0];
        positions[p] = ny * radii[1]; normals[p++] = ny / radii[1];
        positions[p] = nz * radii[2]; normals[p++] = nz / radii[2];
        uvs[uv++] = u; uvs[uv++] = v;
        if (skinned) {
          const vertex = y * (segments + 1) + x, upper = v >= 0.48;
          joints[vertex * 4] = upper ? 1 : 0;
          weights[vertex * 4] = 1;
        }
      }
    }
    const IndexArray = vertexCount > 65535 ? Uint32Array : Uint16Array;
    const indices = new IndexArray(segments * rings * 6);
    let k = 0;
    for (let y = 0; y < rings; y++) for (let x = 0; x < segments; x++) {
      const a = y * (segments + 1) + x, b = a + segments + 1;
      indices[k++] = a; indices[k++] = b; indices[k++] = a + 1;
      indices[k++] = a + 1; indices[k++] = b; indices[k++] = b + 1;
    }
    return { positions, normals, uvs, joints, weights, indices };
  }
  const vehicle = ellipsoid(160, 157, [1, 0.28, 0.48]);
  const character = ellipsoid(100, 100, [0.32, 1, 0.25], true);
  const vehiclePosition = add(vehicle.positions, 34962, 5126, "VEC3", vehicle.positions.length / 3);
  const vehicleNormal = add(vehicle.normals, 34962, 5126, "VEC3", vehicle.normals.length / 3);
  const vehicleUv = add(vehicle.uvs, 34962, 5126, "VEC2", vehicle.uvs.length / 2);
  const vehicleIndices = add(vehicle.indices, 34963, vehicle.indices instanceof Uint32Array ? 5125 : 5123, "SCALAR", vehicle.indices.length);
  const characterPosition = add(character.positions, 34962, 5126, "VEC3", character.positions.length / 3);
  const characterNormal = add(character.normals, 34962, 5126, "VEC3", character.normals.length / 3);
  const characterUv = add(character.uvs, 34962, 5126, "VEC2", character.uvs.length / 2);
  const characterJoints = add(character.joints, 34962, 5121, "VEC4", character.joints.length / 4);
  const characterWeights = add(character.weights, 34962, 5126, "VEC4", character.weights.length / 4);
  const characterIndices = add(character.indices, 34963, 5123, "SCALAR", character.indices.length);
  const times = add(new Float32Array([0, 1, 2]), null, 5126, "SCALAR", 3, [0], [2]);
  const rotations = add(new Float32Array([0,0,0,1, 0,0,0.087156,0.996195, 0,0,0,1]), null, 5126, "VEC4", 3);
  const inverseBind = add(new Float32Array([
    1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1,
    1,0,0,0, 0,1,0,0, 0,0,1,0, 0,-0.5,0,1
  ]), null, 5126, "MAT4", 2);
  const binary = new Uint8Array(align(offset));
  let cursor = 0;
  for (const chunk of chunks) { binary.set(chunk, cursor); cursor += chunk.byteLength; }
  const gltf = {
    asset: { version: "2.0", generator: "GameWave original procedural production-scale benchmark fixture" },
    scene: 0, scenes: [{ nodes: [0, 1] }],
    nodes: [
      { name: "OriginalVehicleBenchmarkMesh", mesh: 0, translation: [-3, 0, 0], scale: [3.2, 0.8, 1.5] },
      { name: "SkinnedCharacterRoot", translation: [3, 0, 0], children: [2, 3] },
      { name: "CharacterUpperJoint", translation: [0, 0.5, 0] },
      { name: "SkinnedCharacterBenchmarkMesh", mesh: 1, skin: 0 }
    ],
    meshes: [
      { name: "Vehicle50kTriangleBenchmark", primitives: [{ attributes: { POSITION: vehiclePosition, NORMAL: vehicleNormal, TEXCOORD_0: vehicleUv }, indices: vehicleIndices, material: 0 }] },
      { name: "Character20kTriangleBenchmark", primitives: [{ attributes: { POSITION: characterPosition, NORMAL: characterNormal, TEXCOORD_0: characterUv, JOINTS_0: characterJoints, WEIGHTS_0: characterWeights }, indices: characterIndices, material: 1 }] }
    ],
    skins: [{ name: "TwoJointCharacterBenchmarkRig", inverseBindMatrices: inverseBind, skeleton: 1, joints: [1, 2] }],
    materials: [
      { name: "VehiclePaint_PBR", pbrMetallicRoughness: { baseColorFactor: [0.12,0.38,0.72,1], metallicFactor: 0.72, roughnessFactor: 0.28 } },
      { name: "CharacterSuit_PBR", pbrMetallicRoughness: { baseColorFactor: [0.72,0.48,0.25,1], metallicFactor: 0.08, roughnessFactor: 0.62 } }
    ],
    animations: [{ name: "CharacterProxyTurn", samplers: [{ input: times, output: rotations, interpolation: "LINEAR" }], channels: [{ sampler: 0, target: { node: 2, path: "rotation" } }] }],
    buffers: [{ byteLength: binary.byteLength }], bufferViews: views, accessors
  };
  const encoder = new TextEncoder(), json = encoder.encode(JSON.stringify(gltf)), jsonLength = align(json.length);
  const jsonChunk = new Uint8Array(jsonLength); jsonChunk.fill(0x20); jsonChunk.set(json);
  const total = 12 + 8 + jsonLength + 8 + binary.byteLength, result = new ArrayBuffer(total), view = new DataView(result);
  view.setUint32(0, 0x46546c67, true); view.setUint32(4, 2, true); view.setUint32(8, total, true);
  view.setUint32(12, jsonLength, true); view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(result, 20, jsonLength).set(jsonChunk);
  const binHeader = 20 + jsonLength;
  view.setUint32(binHeader, binary.byteLength, true); view.setUint32(binHeader + 4, 0x004e4942, true);
  new Uint8Array(result, binHeader + 8, binary.byteLength).set(binary);
  return result;
}
