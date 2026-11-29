// Build twice from the same inputs and compare every emitted file by name and
// SHA-256. Exits non-zero if any byte differs.
//
//   node scripts/reproduce.mjs            two builds of the working tree
//   node scripts/reproduce.mjs --from REV two builds of a commit
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { sha256 } from "./publication.mjs";

const run = promisify(execFile);
const args = process.argv.slice(2);
async function hashes() {
  await run(process.execPath, ["scripts/site.mjs", ...args], { maxBuffer: 64 * 1024 * 1024 });
  const out = new Map();
  for (const e of await readdir("dist", { recursive: true, withFileTypes: true }))
    if (e.isFile()) {
      const file = path.relative("dist", path.join(e.parentPath, e.name));
      out.set(file, sha256(await readFile(path.join("dist", file))));
    }
  return out;
}
const a = await hashes();
const b = await hashes();
const names = [...new Set([...a.keys(), ...b.keys()])].sort();
const differ = names.filter((n) => a.get(n) !== b.get(n));
for (const n of differ) console.error(`differs: ${n}  ${a.get(n) ?? "(absent)"}  ${b.get(n) ?? "(absent)"}`);
console.log(`${names.length} files, ${differ.length} differ. index.html ${a.get("index.html")}`);
process.exitCode = differ.length ? 1 : 0;
