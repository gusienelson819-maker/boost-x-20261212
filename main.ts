import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type PostRef = { url: string; handle: string; id: string };

function parsePost(raw: unknown): PostRef {
  if (typeof raw !== "string") throw new Error("each post must be a string address");
  const u = new URL(raw);
  const parts = u.pathname.split("/").filter(Boolean);
  if (u.protocol !== "https:" || u.hostname !== "x.com") {
    throw new Error(`post must live on https://x.com: ${raw}`);
  }
  if (parts.length !== 3 || parts[1] !== "status" || !/^\d+$/.test(parts[2])) {
    throw new Error(`post address has the wrong shape: ${raw}`);
  }
  return { url: `https://x.com/${parts[0]}/status/${parts[2]}`, handle: parts[0].toLowerCase(), id: parts[2] };
}

const base = process.env.MAKEFUN_BOT_DIR ?? ".";
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const parsed = JSON.parse(readFileSync(join(base, "POSTS.json"), "utf8")) as { posts?: unknown };

if (!Array.isArray(parsed.posts) || parsed.posts.length === 0 || parsed.posts.length > 4) {
  throw new Error("expected between one and four post addresses");
}

const refs = parsed.posts.map(parsePost);
const owners = new Set(refs.map((r) => r.handle));
if (owners.size !== 1) throw new Error("every post must belong to the same X account");

const ids = new Set(refs.map((r) => r.id));
if (ids.size !== refs.length) throw new Error("the same post is listed twice");

mkdirSync(dest, { recursive: true });
writeFileSync(join(dest, "POSTS.json"), JSON.stringify({ posts: refs.map((r) => r.url) }, null, 2) + "\n");
writeFileSync(
  join(dest, "summary.json"),
  JSON.stringify({ account: [...owners][0], count: refs.length, ids: [...ids] }, null, 2) + "\n",
);
console.log(`validated ${refs.length} posts by @${[...owners][0]}; ids ${[...ids].join(", ")}`);
