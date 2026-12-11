// Validator + copier for the four quote posts in POSTS.json.
// Reads the list from MAKEFUN_BOT_DIR, checks every URL, then writes
// a byte-identical copy into MAKEFUN_OUTPUT_DIR.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const urlPattern = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const raw = (() => {
  try {
    return readFileSync(join(botDir, "POSTS.json"));
  } catch {
    fail(`cannot read POSTS.json in ${botDir}`);
  }
})();

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail("POSTS.json must be an object with a posts array");
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must contain a "posts" array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1-4 posts, got ${posts.length}`);
}

const seen = new Set<string>();

function checkPost(post: unknown): string {
  if (typeof post !== "string" || !urlPattern.test(post)) {
    fail(`invalid post URL: ${String(post)}`);
  }
  if (seen.has(post)) {
    fail(`duplicate post URL: ${post}`);
  }
  seen.add(post);
  return post;
}

const validPosts = posts.map(checkPost);

try {
  writeFileSync(join(outDir, "POSTS.json"), raw);
} catch {
  fail(`cannot write POSTS.json to ${outDir}`);
}

const copied = readFileSync(join(outDir, "POSTS.json"));
if (!copied.equals(raw)) {
  fail("copied POSTS.json does not match the source");
}

console.log(`ok: validated ${validPosts.length} post(s) and copied POSTS.json to /output`);
