import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const data = JSON.parse(readFileSync(join(root, "POSTS.json"), "utf8")) as { posts?: unknown };
if (!Array.isArray(data.posts) || data.posts.length < 1 || data.posts.length > 4) {
  throw new Error("POSTS.json must name 1 to 4 posts");
}
const posts = data.posts.map((p) => {
  if (typeof p !== "string" || !/^https:\/\/x\.com\/[^/]+\/status\/\d+$/.test(p)) {
    throw new Error(`Bad post address: ${String(p)}`);
  }
  return p;
});
if (new Set(posts).size !== posts.length) throw new Error("Posts must be distinct");

// All posts must come from one X account, as the bounty requires.
const handles = new Set(posts.map((p) => new URL(p).pathname.split("/")[1].toLowerCase()));
if (handles.size !== 1) throw new Error("All posts must be from one X account");

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts }, null, 2) + "\n");
console.log(`Wrote ${posts.length} post addresses from @${[...handles][0]}`);
