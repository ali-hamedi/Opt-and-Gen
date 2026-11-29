// List the media bucket's objects under a prefix and show which are mapped in
// publication/media.yml. Read-only. Uses the Cloudflare API with the token of
// an authenticated `wrangler login` (read from wrangler's own config; never
// printed) or CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID from the environment.
//   npm run media:inventory [-- --prefix videos/] [--json]
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { mediaKeys } from "./media-allowlist.mjs";

const BUCKET = "opt-and-gen-media";
const args = process.argv.slice(2);
const prefix = args.includes("--prefix") ? args[args.indexOf("--prefix") + 1] : "videos/";

async function token() {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN;
  for (const dir of [path.join(os.homedir(), ".config/.wrangler/config"), path.join(os.homedir(), ".wrangler/config")]) {
    const text = await readFile(path.join(dir, "default.toml"), "utf8").catch(() => null);
    const m = text && /^oauth_token\s*=\s*"([^"]+)"/m.exec(text);
    if (m) return m[1];
  }
  throw Error("Not authenticated with Cloudflare: run `npx wrangler@4 login` (or set CLOUDFLARE_API_TOKEN)");
}
async function api(t, url) {
  const r = await fetch("https://api.cloudflare.com/client/v4/" + url, { headers: { Authorization: "Bearer " + t } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw Error(`Cloudflare API ${r.status}: ${(j.errors ?? []).map((e) => e.message).join("; ") || "request failed"}`);
  return j;
}

const t = await token();
const account = process.env.CLOUDFLARE_ACCOUNT_ID ?? (await api(t, "accounts")).result?.[0]?.id;
if (!account) throw Error("No Cloudflare account visible to this login");
const objects = [];
let cursor = "";
do {
  const q = new URLSearchParams({ prefix, per_page: "1000", ...(cursor ? { cursor } : {}) });
  const j = await api(t, `accounts/${account}/r2/buckets/${BUCKET}/objects?${q}`);
  for (const o of j.result ?? []) objects.push({ key: o.key, size: o.size, type: o.http_metadata?.contentType ?? null, uploaded: o.last_modified ?? null });
  cursor = j.result_info?.is_truncated ? j.result_info.cursor : "";
} while (cursor);
const mapped = new Set(mediaKeys(await readFile("publication/media.yml", "utf8")));
const rows = objects.map((o) => ({ ...o, mapped: mapped.has(o.key) }));
if (args.includes("--json")) console.log(JSON.stringify({ bucket: BUCKET, prefix, objects: rows }, null, 2));
else {
  for (const r of rows) console.log(`${r.mapped ? "mapped  " : "unmapped"}  ${String(r.size).padStart(11)}  ${r.type ?? "-"}  ${r.key}`);
  console.log(`${rows.length} objects under ${prefix}; ${rows.filter((r) => r.mapped).length} mapped in publication/media.yml`);
  const missing = [...mapped].filter((k) => k.startsWith(prefix) && !objects.some((o) => o.key === k));
  if (missing.length) console.log(`Registered but absent from the bucket: ${missing.join(", ")}`);
}
