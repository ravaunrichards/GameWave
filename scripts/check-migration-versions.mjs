import assert from "node:assert/strict";
import { loadVerifiedMigrationSet } from "./migration-manifest.mjs";

const { manifest, entries } = await loadVerifiedMigrationSet();
assert.equal(manifest.formatVersion, 1, "Unsupported migration manifest format");
assert.equal(manifest.project, "Tikora");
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

assert.equal(entries.length, 23, "Expected 18 historical GameWave migrations plus TIKORA-shared permissions, room chat, fail-closed defaults, room gifts and private host-owned replay storage");
assert.equal(entries[0].version, "20261225025537", "Standalone migration history must preserve original applied versions");
assert.equal(entries.at(-1).version, "20261228070000", "Latest source module must map to TIKORA global migration 235");
console.log("Verified " + entries.length + " GameWave source modules; 019→231 media permissions, 020→232 room chat, 021→233 fail-closed guest defaults, 022→234 room gifts, 023→235 private cloud replays.");
