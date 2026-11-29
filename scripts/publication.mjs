// Release policy. Everything here is pure with respect to a snapshot: the
// caller decides which snapshot (working tree, index, commit tree, artifact)
// is verified, and the manifest, inventory and bytes all come from it.
import { createHash } from "node:crypto";
import { validateCatalogue, ASSET_NAME } from "../src/data/schema.ts";
import { NOTICES, noticedPackages } from "./notices.mjs";

export { validateCatalogue };

export const MANIFEST = "publication/release.json";
export const CATALOGUE = "publication/catalogue.json";
export const ASSET_DIR = "publication/assets/";

const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$|^\.[A-Za-z0-9][A-Za-z0-9._-]*$/;
const DIGEST = /^[0-9a-f]{64}$/;

/** A repository-relative path with no traversal, absolute or hidden tricks. */
export function checkPath(file) {
  const parts = typeof file === "string" ? file.split("/") : [];
  if (
    !parts.length ||
    file.length > 200 ||
    !parts.every((s) => SEGMENT.test(s) && s !== "." && s !== "..") ||
    parts.some((s) => s.toLowerCase() === ".git")
  )
    throw Error("Unsafe release path: " + JSON.stringify(file));
  return file;
}

export const sha256 = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");

/** Parse and structurally validate release.json bytes. */
export function parseManifest(bytes) {
  let manifest;
  try {
    manifest = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw Error("Release manifest is not valid JSON");
  }
  const sections = ["inputs", "assets", "repository"];
  if (
    !manifest ||
    typeof manifest !== "object" ||
    Array.isArray(manifest) ||
    Object.keys(manifest).sort().join() !== [...sections].sort().join()
  )
    throw Error("Release manifest must contain exactly: " + sections.join(", "));
  const owner = new Map();
  for (const section of sections) {
    const entries = manifest[section];
    if (!entries || typeof entries !== "object" || Array.isArray(entries))
      throw Error(`Release manifest section ${section} must be an object`);
    for (const [name, digest] of Object.entries(entries)) {
      if (!DIGEST.test(digest))
        throw Error(`Invalid digest for ${section} ${name}`);
      if (section === "assets" && !ASSET_NAME.test(name))
        throw Error("Unsupported asset name: " + name);
      const file = checkPath(section === "assets" ? ASSET_DIR + name : name);
      if (file === MANIFEST) throw Error("The manifest cannot approve itself");
      if (owner.has(file))
        throw Error(`${file} is approved twice (${owner.get(file)}, ${section})`);
      owner.set(file, section);
    }
  }
  for (const required of ["index.html", CATALOGUE])
    if (!Object.hasOwn(manifest.inputs, required))
      throw Error("Release inputs must include " + required);
  return manifest;
}

/** Every approved path with its digest, keyed by repository path. */
export function approvals(manifest) {
  return new Map([
    ...Object.entries(manifest.inputs),
    ...Object.entries(manifest.repository),
    ...Object.entries(manifest.assets).map(([n, d]) => [ASSET_DIR + n, d]),
  ]);
}

const MAGIC = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  pdf: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-",
};

export function validateAsset(name, bytes) {
  const ext = ASSET_NAME.exec(name)?.[1];
  if (!ext) throw Error("Unsupported attachment name: " + name);
  if (!MAGIC[ext](bytes)) throw Error(`${name} is not a ${ext.toUpperCase()}`);
}

const decoder = new TextDecoder("utf-8", { fatal: true });
export function isText(bytes) {
  if (bytes.includes(0)) return false;
  try {
    decoder.decode(bytes);
    return true;
  } catch {
    return false;
  }
}

/**
 * Text files are the default. The only binaries a snapshot may contain are
 * approved attachments, PNG documentation images and WebP site images under
 * src/assets/, each matching its magic number. Anything else that is not UTF-8 text is rejected even if approved.
 */
function checkContent(file, bytes) {
  if (file.startsWith(ASSET_DIR))
    return validateAsset(file.slice(ASSET_DIR.length), bytes);
  if (/^docs\/images\/[a-z0-9-]+\.png$/.test(file)) {
    if (!MAGIC.png(bytes)) throw Error(file + " is not a PNG");
    return;
  }
  if (/^src\/assets\/[a-z0-9-]+\.webp$/.test(file)) {
    const riff = bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP";
    if (!riff) throw Error(file + " is not a WebP image");
    return;
  }
  if (!isText(bytes)) throw Error("Unexpected binary file: " + file);
}

/**
 * Verify one snapshot. The manifest, the inventory, file modes and bytes are
 * all read from `snapshot`, never from anywhere else.
 */
export async function verifySnapshot(snapshot) {
  const problems = [];
  const where = (message) => problems.push(`${snapshot.label}: ${message}`);
  if (!snapshot.has(MANIFEST)) {
    where("no release manifest");
    return { ok: false, problems };
  }
  let manifest;
  try {
    manifest = parseManifest(await snapshot.read(MANIFEST));
  } catch (error) {
    where(error.message);
    return { ok: false, problems };
  }
  const approved = approvals(manifest);
  for (const file of snapshot.paths()) {
    try {
      checkPath(file);
    } catch (error) {
      where(error.message);
      continue;
    }
    if (file !== MANIFEST && !approved.has(file))
      where("unreviewed file " + file);
    const kind = snapshot.kind(file);
    if (kind !== "file") where(`${file} is a ${kind}; only regular files may be published`);
  }
  for (const [file, digest] of approved) {
    if (!snapshot.has(file)) {
      where("approved file is missing: " + file);
      continue;
    }
    if (snapshot.kind(file) !== "file") continue;
    const bytes = await snapshot.read(file);
    if (sha256(bytes) !== digest) {
      where("changed since review: " + file);
      continue;
    }
    try {
      checkContent(file, bytes);
    } catch (error) {
      where(error.message);
    }
  }
  if (snapshot.has(CATALOGUE) && snapshot.kind(CATALOGUE) === "file") {
    try {
      validateCatalogue(
        JSON.parse((await snapshot.read(CATALOGUE)).toString("utf8")),
        manifest.assets,
      );
    } catch (error) {
      where(error.message);
    }
  }
  return { ok: problems.length === 0, problems, manifest };
}

const ARTIFACT_ASSET =
  /^assets\/[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.(js|css|woff2|woff|ttf|webp)$/;

/**
 * Verify a generated Pages artifact: only the shell, hashed bundles and fonts,
 * and approved figures may appear, and no file may carry a local path or the
 * private reader's API.
 */
export async function verifyArtifact(snapshot, manifest, { forbidden = [], base } = {}) {
  const problems = [];
  const where = (m) => problems.push(`${snapshot.label}: ${m}`);
  const figures = new Map(
    Object.entries(manifest.assets).map(([n, d]) => ["figures/" + n, d]),
  );
  const needles = [
    "/api/notes",
    "/api/note/",
    "/api/graph",
    "Obsidian Vault",
    "/home/",
    "/Users/",
    "file://",
    ...forbidden,
  ].filter(Boolean);
  for (const required of ["index.html", "404.html", ".nojekyll", NOTICES])
    if (!snapshot.has(required)) where("missing " + required);
  for (const file of snapshot.paths()) {
    if (snapshot.kind(file) !== "file") {
      where(`${file} is a ${snapshot.kind(file)}`);
      continue;
    }
    const bytes = await snapshot.read(file);
    if (figures.has(file)) {
      if (sha256(bytes) !== figures.get(file)) where("changed figure " + file);
      continue;
    }
    const allowed =
      ["index.html", "404.html", ".nojekyll", "sitemap.xml", NOTICES].includes(file) ||
      ARTIFACT_ASSET.test(file);
    if (!allowed) where("unexpected artifact " + file);
    if (/\.(js|css|html|xml)$/.test(file) || file === ".nojekyll") {
      const body = bytes.toString("utf8");
      for (const needle of needles)
        if (body.includes(needle)) where(`${file} contains "${needle}"`);
      if (/sourceMappingURL/.test(body)) where(file + " references a source map");
    }
  }
  if (snapshot.has("index.html") && snapshot.has("404.html")) {
    const [a, b] = await Promise.all([
      snapshot.read("index.html"),
      snapshot.read("404.html"),
    ]);
    if (!a.equals(b)) where("404.html must equal index.html");
  }
  // Every local URL in the shell must live under the base path, or the site
  // would load nothing (or another site's files) once served from Pages.
  if (base && snapshot.has("index.html")) {
    const html = (await snapshot.read("index.html")).toString("utf8");
    for (const [, url] of html.matchAll(/\s(?:src|href)="([^"]*)"/g))
      if (!/^(?:https:\/\/|data:|#|mailto:)/.test(url) && !url.startsWith(base))
        where(`index.html references ${url} outside the base path ${base}`);
  }
  // Bundled third-party code and fonts must ship with their licence notices.
  if (snapshot.has(NOTICES)) {
    const listed = noticedPackages((await snapshot.read(NOTICES)).toString("utf8"));
    for (const pkg of ["react", "react-dom"])
      if (!listed.includes(pkg)) where(`${NOTICES} does not list ${pkg}`);
  }
  if (snapshot.has(".nojekyll") && (await snapshot.read(".nojekyll")).length)
    where(".nojekyll must be empty");
  return { ok: problems.length === 0, problems };
}
