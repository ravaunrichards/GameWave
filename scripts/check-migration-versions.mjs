import assert from "node:assert/strict";
import { loadVerifiedMigrationSet } from "./migration-manifest.mjs";

const { manifest, entries } = await loadVerifiedMigrationSet();
assert.equal(manifest.formatVersion, 1, "Unsupported migration manifest format");
assert.equal(manifest.project, "GameWave");
assert.ok(entries.length > 0, "No GameWave migrations were found");
assert.equal(new Set(entries.map((entry) => entry.version)).size, entries.length, "Supabase migration versions must be unique");
assert.equal(new Set(entries.map((entry) => entry.file)).size, entries.length, "Migration filenames must be unique");
assert.equal(new Set(entries.map((entry) => entry.gitBlobSha1)).size, entries.length, "Migration SQL contents must be unique");

for (let index = 0; index < entries.length; index += 1) {
  const entry = entries[index];
  const expectedSequence = String(index + 1).padStart(3, "0");
  assert.equal(entry.sequence, index + 1, "Expected migration sequence " + expectedSequence + ", received " + entry.file);
  assert.match(entry.file, /^\d{3}_gamewave_[a-z0-9]+(?:_[a-z0-9]+)*\.sql$/, "Invalid GameWave migration filename: " + entry.file);
  if (index > 0) assert.ok(entry.version > entries[index - 1].version, "Supabase migration versions must increase at " + entry.file);
}

assert.equal(entries.length, 18, "Expected all 18 GameWave database migrations");
assert.equal(entries[0].version, "20261225025537", "Standalone migration history must preserve original applied versions");
assert.equal(entries.at(-1).version, "20261225055448", "Latest standalone migration version must match applied realtime room events migration");
console.log("Verified " + entries.length + " numbered GameWave migrations and preserved all applied Supabase version IDs.");
