// Third-party notices for the public artifact. Every npm package whose code,
// styles or fonts end up in the bundle is listed with its licence text, as the
// MIT, BSD, Apache and OFL licences of those packages require.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

export const NOTICES = "THIRD-PARTY-NOTICES.txt";
const HEADER = "== ";

/** The package directory under node_modules that holds `id`, or null. */
export function packageRoot(id) {
  const clean = id.replace(/^\0+/, "").split("?")[0];
  const marker = `${path.sep}node_modules${path.sep}`;
  const at = clean.lastIndexOf(marker);
  if (at < 0) return null;
  const rest = clean.slice(at + marker.length).split(path.sep);
  const name = rest[0].startsWith("@") ? rest.slice(0, 2).join(path.sep) : rest[0];
  return clean.slice(0, at + marker.length) + name;
}

/** Render the notices for the packages that contain any of `moduleIds`. */
export async function renderNotices(moduleIds) {
  const roots = [...new Set([...moduleIds].map(packageRoot).filter(Boolean))];
  const entries = [];
  for (const root of roots) {
    const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
    const file = (await readdir(root))
      .filter((f) => /^(licen[cs]e|copying|notice)(\.(md|txt))?$/i.test(f))
      .sort()[0];
    let text;
    if (file) text = (await readFile(path.join(root, file), "utf8")).replace(/\r\n/g, "\n").trim();
    else if (pkg.license) {
      // Some packages declare a licence but ship no text: record what they declare.
      const author = typeof pkg.author === "object" ? pkg.author?.name : pkg.author;
      const repo = typeof pkg.repository === "object" ? pkg.repository?.url : pkg.repository;
      text =
        `The package ships no licence file. Its package.json declares the ${pkg.license} licence` +
        (author ? `, author ${author}` : "") + (repo ? `, source ${repo}` : "") + ".";
    } else throw Error(`bundled package ${pkg.name} declares no licence`);
    entries.push({ name: pkg.name, version: pkg.version, license: pkg.license ?? "see text", text });
  }
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return (
    "Third-party software and fonts included in this site.\n" +
    "Each package is listed with its version, declared licence and the licence text it ships.\n\n" +
    entries
      .map((e) => `${HEADER}${e.name}@${e.version} (${e.license}) ==\n\n${e.text}\n`)
      .join("\n")
  );
}

/** Package names listed in a notices file. */
export function noticedPackages(text) {
  return [...text.matchAll(/^== (\S+)@\S+ \(.*\) ==$/gm)].map((m) => m[1]);
}

/** Vite plugin: write the notices next to the shell. */
export function noticesPlugin() {
  let root = process.cwd();
  return {
    name: "third-party-notices",
    configResolved(config) {
      root = config.root;
    },
    async generateBundle(_options, bundle) {
      const ids = new Set();
      for (const out of Object.values(bundle))
        if (out.type === "chunk") for (const id of Object.keys(out.modules ?? {})) ids.add(id);
      // CSS and the fonts it references are not chunk modules; emitted assets
      // record the files they came from.
      for (const out of Object.values(bundle))
        if (out.type === "asset")
          for (const name of [...(out.originalFileNames ?? []), out.originalFileName].filter(Boolean))
            ids.add(path.resolve(root, name));
      for (const id of this.getModuleIds()) if (/\.css(\?|$)/.test(id)) ids.add(id);
      this.emitFile({ type: "asset", fileName: NOTICES, source: await renderNotices(ids) });
    },
  };
}
