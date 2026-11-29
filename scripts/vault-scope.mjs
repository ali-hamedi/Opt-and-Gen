// The one gate for reading the owner's Obsidian vault. Only notes inside the
// allowlisted folders may be listed or read; everything else in the vault is
// never listed, opened or stat'ed. Every vault reader in this repository
// (workspace index, vault matching, reading CLI, private preview, release
// scan) goes through this module.
//
// Fail closed: a path is accepted only if it is a plain relative path inside
// an allowed root, and only if the file on disk is reached without any
// symbolic link (the resolved real path must equal the lexical path).
import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import path from "node:path";

/** Vault-relative folders that may be read. Nothing else in the vault may. */
export const ALLOWED_ROOTS = Object.freeze([
  "Opt-research/papers",
  "Opt-research/notes",
  "Math",
  "ML",
]);

export class ScopeError extends Error {}
const refuse = (why) => {
  throw new ScopeError(why);
};

/** Segments of a relative path after every percent-decoding pass. */
function decodedForms(value) {
  const forms = [value];
  let current = value;
  for (let i = 0; i < 4; i++) {
    let next;
    try {
      next = decodeURIComponent(current);
    } catch {
      break;
    }
    if (next === current) break;
    forms.push(next);
    current = next;
  }
  return forms;
}

/**
 * Lexical check only (touches no file): the vault-relative path `rel` in
 * forward-slash form if it lies inside one of `roots`, else a ScopeError.
 */
export function checkRelative(rel, roots = ALLOWED_ROOTS) {
  if (typeof rel !== "string" || !rel) refuse("empty path");
  if (rel.includes("\0")) refuse("NUL in path");
  for (const form of decodedForms(rel)) {
    if (form.includes("\\")) refuse("backslash in path");
    if (form.startsWith("/") || /^[A-Za-z]:/.test(form)) refuse("absolute path");
    const parts = form.split("/");
    if (parts.some((p) => p === "" || p === "." || p === "..")) refuse("traversal or empty segment");
  }
  const parts = rel.split("/");
  if (parts.some((p) => p.startsWith("."))) refuse("hidden segment");
  const root = roots.find((r) => rel.startsWith(r + "/"));
  if (!root) refuse("outside the readable folders");
  return rel;
}

/**
 * Open the vault at `vaultDir` restricted to `roots`. The vault directory
 * itself and each root must be real directories (no symlink on the way).
 */
export async function openScope(vaultDir, roots = ALLOWED_ROOTS) {
  for (const r of roots) checkRelative(r + "/x", [r]);
  const vault = path.resolve(vaultDir);
  const real = await realpath(vault).catch(() => null);
  if (real !== vault) refuse("vault path is missing or contains a symbolic link");
  const present = [];
  for (const r of roots) {
    const full = path.join(vault, ...r.split("/"));
    const st = await lstat(full).catch(() => null);
    if (!st) continue; // an absent root is simply empty
    if (!st.isDirectory() || (await realpath(full)) !== full) refuse(`readable folder ${r} is not a plain directory`);
    present.push(r);
  }

  /** Absolute path of an allowed file, after the physical check. */
  async function resolve(rel) {
    checkRelative(rel, roots);
    const full = path.join(vault, ...rel.split("/"));
    const st = await lstat(full).catch(() => null);
    if (!st || !st.isFile()) refuse("not a readable file");
    if ((await realpath(full)) !== full) refuse("reached through a symbolic link");
    return full;
  }

  return {
    vault,
    roots: [...roots],
    present,
    check: (rel) => checkRelative(rel, roots),
    /** True if `rel` is lexically inside the allowed roots (touches nothing). */
    allows(rel) {
      try {
        checkRelative(rel, roots);
        return true;
      } catch {
        return false;
      }
    },
    resolve,
    async read(rel) {
      return readFile(await resolve(rel));
    },
    async stat(rel) {
      return lstat(await resolve(rel));
    },
    /**
     * Every file below the allowed roots (optionally with extension `ext`),
     * as vault-relative forward-slash paths. Only the roots and their
     * descendants are listed; dot entries and symbolic links are skipped.
     */
    async files(ext) {
      const out = [];
      async function visit(dirRel) {
        const dir = path.join(vault, ...dirRel.split("/"));
        for (const e of await readdir(dir, { withFileTypes: true })) {
          if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
          const rel = dirRel + "/" + e.name;
          if (e.isDirectory()) await visit(rel);
          else if (e.isFile() && (!ext || e.name.toLowerCase().endsWith(ext))) {
            const full = path.join(vault, ...rel.split("/"));
            if ((await realpath(full)) === full) out.push(rel);
          }
        }
      }
      for (const r of present) await visit(r);
      return out.sort();
    },
  };
}
