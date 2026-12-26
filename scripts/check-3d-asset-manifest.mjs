import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("public/assets/3d/asset-manifest.json", "utf8"));
assert.equal(manifest.schemaVersion, 1, "3D asset manifest schema version must be 1");
assert.equal(manifest.runtimeRoot, "/assets/3d/", "3D asset runtime root must remain scoped to /assets/3d/");
assert.ok(Array.isArray(manifest.assets), "3D asset manifest assets must be an array");

const ids = new Set();
const statuses = new Set([
  "discovered", "license-pending", "license-approved", "acquired",
  "validated", "catalogued", "installed", "in-game-tested", "published"
]);

for (const asset of manifest.assets) {
  assert.ok(asset && typeof asset === "object", "Each 3D asset entry must be an object");
  assert.match(asset.id ?? "", /^[a-z0-9][a-z0-9-]{2,63}$/, "Each asset needs a stable lowercase asset ID");
  assert.ok(!ids.has(asset.id), `Duplicate 3D asset ID: ${asset.id}`);
  ids.add(asset.id);
  for (const field of ["title", "gameId", "assetType", "creator", "provider", "sourceUrl", "licenseStatus", "status"]) {
    assert.ok(typeof asset[field] === "string" && asset[field].trim(), `Asset ${asset.id} is missing ${field}`);
  }
  assert.match(asset.sourceUrl, /^https:\/\//, `Asset ${asset.id} sourceUrl must use HTTPS`);
  assert.ok(statuses.has(asset.status), `Asset ${asset.id} has an unsupported workflow status`);
  assert.ok(["model", "texture", "material", "environment", "animation", "audio", "vfx"].includes(asset.assetType), `Asset ${asset.id} has an unsupported assetType`);

  if (["license-approved", "acquired", "validated", "catalogued", "installed", "in-game-tested", "published"].includes(asset.status)) {
    assert.equal(asset.licenseStatus, "approved", `Asset ${asset.id} cannot advance without approved license status`);
    assert.ok(typeof asset.licenseName === "string" && asset.licenseName.trim(), `Asset ${asset.id} needs an exact license name`);
    assert.match(asset.licenseUrl ?? "", /^https:\/\//, `Asset ${asset.id} needs an HTTPS license reference`);
    for (const permission of ["commercialUse", "modification", "redistribution"]) {
      assert.equal(typeof asset.permissions?.[permission], "boolean", `Asset ${asset.id} needs an explicit ${permission} permission value`);
      assert.equal(asset.permissions[permission], true, `Asset ${asset.id} is blocked because ${permission} is not permitted`);
    }
    assert.match(asset.sha256 ?? "", /^[a-f0-9]{64}$/i, `Asset ${asset.id} needs a SHA-256 checksum`);
    assert.match(asset.runtimePath ?? "", /^\/assets\/3d\/(models|textures|environments|animations)\/[a-zA-Z0-9._/-]+\.(glb|gltf|png|jpg|jpeg|webp|ktx2)$/i, `Asset ${asset.id} has an invalid runtime path`);
    assert.ok(!asset.runtimePath.includes(".."), `Asset ${asset.id} runtime path cannot traverse directories`);
    assert.ok(typeof asset.downloadedAt === "string" && !Number.isNaN(Date.parse(asset.downloadedAt)), `Asset ${asset.id} needs an ISO-compatible acquisition date`);
  }
}

console.log(`PASS: 3D asset manifest schema and provenance checks (${manifest.assets.length} asset records).`);
