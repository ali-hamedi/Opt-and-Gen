import path from "node:path";
import { readFile } from "node:fs/promises";
import { checkPublic, markdownParts, validateMedia } from "./content.mjs";
import { splitFrontmatter } from "./vault-match.mjs";

export async function noteSite(dir, base) {
  const { notes } = await checkPublic(dir);
  const catalogue = JSON.parse(
    await readFile(path.join(dir, "catalogue.json")),
  );
  const media = validateMedia(
    await readFile(path.join(dir, "media.yml"), "utf8"),
    new Set(notes.map((n) => n.id)),
  );
  const conceptAliases = JSON.parse(
    await readFile(path.join(dir, "concept-aliases.json")),
  );
  const names = new Map(),
    pages = [];
  const norm = (s) => s.normalize("NFC").toLowerCase().replace(/\.md$/, "");
  function alias(name, href, title) {
    const k = norm(name);
    if (!names.has(k)) names.set(k, { href, title });
    else if (names.get(k)?.href !== href) names.set(k, null);
  }
  for (const n of notes) {
    for (const s of [n.path, path.basename(n.path), n.title, n.slug])
      alias(s, "/notes/" + n.slug, n.title);
  }
  const publishedNames = new Set(names.keys());
  for (const [kind, items] of [
    ["papers", catalogue.papers],
    ["concepts", catalogue.concepts],
  ]) {
    for (const item of items)
      for (const s of [
        item.id,
        item.title,
        item.shortTitle,
        ...(kind === "concepts" ? (conceptAliases[item.id] ?? []) : []),
      ].filter(Boolean)) {
        if (!publishedNames.has(norm(s)))
          alias(s, "/" + kind + "/" + item.id, item.title);
      }
  }
  for (const { path: sourcePath, digest, provenance, ...n } of notes) {
    const links = new Set();
    const raw = await readFile(path.join(dir, "notes", n.slug + ".md"), "utf8");
    // Keep Markdown code examples intact while rewriting prose links.
    let removedTitle = false;
    const body = markdownParts(splitFrontmatter(raw).body)
      .map((part, index) =>
        index % 2
          ? part
          : part
              .replace(/%%[\s\S]*?%%/g, "")
              .replace(/^# (.+)\r?\n?/m, (line, heading) => {
                if (removedTitle || heading.trim() !== n.title) return line;
                removedTitle = true;
                return "";
              })
              .replace(
                /!\[\[[^\]]*\]\]|!\[[^\]]*\](?:\([^\n]*?\)|\[[^\]]*\])?/g,
                "",
              )
              .replace(
                /\[\[([^\]|#]*)(#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
                (whole, target, anchor = "", label) => {
                  if (!target.trim()) return whole;
                  const key = norm(target.trim());
                  const sibling = norm(
                    path.posix.dirname(sourcePath) + "/" + target.trim(),
                  );
                  const match = names.has(key)
                    ? names.get(key)
                    : names.get(sibling);
                  if (!match) return "Private or unavailable";
                  links.add(match.href);
                  return (
                    "[[" +
                    match.href +
                    anchor +
                    "|" +
                    (label ?? match.title) +
                    "]]"
                  );
                },
              ),
      )
      .join("");
    const drawings = await Promise.all(
      n.drawings.map(async (d) => ({
        alt: d.alt,
        url:
          "data:image/svg+xml;base64," +
          (await readFile(path.join(dir, d.file))).toString("base64"),
      })),
    );
    pages.push({
      ...n,
      drawings,
      body,
      links: [...links],
      video: media.notes[n.id]?.video,
    });
  }
  const routes = [
    "",
    "graph",
    "papers",
    "notes",
    "hub",
    "atlas",
    "library",
    ...catalogue.papers.map((p) => "papers/" + p.id),
    ...catalogue.concepts.map((c) => "concepts/" + c.id),
    ...notes.map((n) => "notes/" + n.slug),
  ];
  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    routes
      .map(
        (r) =>
          "<url><loc>https://ali-hamedi.github.io" + base + r + "</loc></url>",
      )
      .join("\n") +
    "\n</urlset>\n";
  return {
    name: "published-notes",
    resolveId(id) {
      if (id === "virtual:personal-notes") return "\0" + id;
    },
    load(id) {
      if (id === "\0virtual:personal-notes")
        return "export default " + JSON.stringify(pages);
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: sitemap,
      });
    },
  };
}
