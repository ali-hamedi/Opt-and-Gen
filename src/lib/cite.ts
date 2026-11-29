import type { Paper } from "../data/schema";

const surname = (name: string) => name.trim().split(/\s+/).pop() ?? name;

/** "Frankle & Carbin", "Frankle et al." */
export function shortAuthors(authors: string[]): string {
  if (authors.length === 1) return surname(authors[0]);
  if (authors.length === 2) return `${surname(authors[0])} & ${surname(authors[1])}`;
  return `${surname(authors[0])} et al.`;
}

/** "J. Frankle", "G. K. Dziugaite" */
export function initialled(name: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts.pop() ?? "";
  return [...parts.map((p) => p.split("-").map((q) => q[0] + ".").join("-")), last].join(" ");
}

/** Author list for a bibliography line, truncated after `max` names. */
export function authorLine(authors: string[], max = 6): string {
  const names = authors.map(initialled);
  if (names.length <= max) {
    if (names.length < 3) return names.join(" and ");
    return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1];
  }
  return names.slice(0, max).join(", ") + `, and ${names.length - max} others`;
}

/** A plain-text reference suitable for copying into notes. */
export function reference(p: Pick<Paper, "authors" | "year" | "title" | "venue" | "url">): string {
  return `${authorLine(p.authors, 20)} (${p.year}). ${p.title}. ${p.venue}. ${p.url}`;
}

export function bibtex(p: Paper): string {
  const key = (p.authors[0].split(/\s+/).pop() ?? "paper").toLowerCase().replace(/[^a-z]/g, "") + p.year;
  const journal = ["PNAS", "JMLR", "TMLR"].includes(p.venue);
  const preprint = p.venue === "arXiv preprint";
  const web = p.venue === "Transformer Circuits Thread";
  const type = journal ? "article" : preprint || web ? "misc" : "inproceedings";
  const lines = [
    `  title = {${p.title}}`,
    `  author = {${p.authors.join(" and ")}}`,
    `  year = {${p.year}}`,
    ...(web ? [`  howpublished = {\\url{${p.url}}}`] : preprint ? [] : [`  ${journal ? "journal" : "booktitle"} = {${p.venue}}`]),
    `  url = {${p.url}}`,
    ...(p.arxiv ? [`  eprint = {${p.arxiv}}`, "  archivePrefix = {arXiv}"] : []),
  ];
  return `@${type}{${key},\n${lines.join(",\n")}\n}`;
}

export function summarySource(basis: "abstract" | "page" | "full-text") {
  if (basis === "full-text") return "Summary of the full text";
  return basis === "abstract" ? "Paraphrase of the abstract" : "Summary of the publisher/research page";
}
