import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { generateReply } from "../src/engine.js";

const __filename = fileURLToPath(import.meta.url);
const base = join(__filename, "..", "..");
const knowledgeBase = JSON.parse(await readFile(join(base, "data", "knowledgeBase.json"), "utf8"));

const release = generateReply(
  "Can I ship this release if canary validation is uncertain?",
  knowledgeBase
);

assert.equal(release.intent, "release_readiness");
assert.ok(release.confidence >= 0.35);
assert.ok(release.citations.length > 0);
assert.match(release.response, /Recommended action plan/i);

const generic = generateReply("hello there", knowledgeBase);
assert.equal(generic.intent, "general_assistance");
assert.ok(generic.confidence >= 0.28);

console.log("engine.test.js passed");
