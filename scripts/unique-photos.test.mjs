import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("no photo is used twice on the marketing pages", () => {
  const uses = new Map();
  for (const file of readdirSync(path.join(root, "src"), { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    for (const [photo] of readFileSync(path.join(root, "src", file), "utf8").matchAll(/\/samples\/[\w-]+\.jpg/g)) {
      uses.set(photo, [...(uses.get(photo) ?? []), file]);
    }
  }
  assert.ok(uses.size > 0);
  assert.deepEqual([...uses].filter(([, files]) => files.length > 1), []);
});

test("no two photo files are the same picture", () => {
  const folder = path.join(root, "public", "samples");
  const hashes = readdirSync(folder).map((file) => createHash("sha256").update(readFileSync(path.join(folder, file))).digest("hex"));
  assert.equal(new Set(hashes).size, hashes.length);
});
