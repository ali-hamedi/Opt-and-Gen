// Coverage is over distinct catalogue targets, including those with zero candidates.
const kinds = ["author", "curated", "overview", "unavailable"];
export const strongest = (...states) => kinds.find(kind => states.includes(kind)) ?? "unavailable";

const bands = {
  personal: { states: ["author", "curated"], low: 40, high: 60 },
  overview: { states: ["overview"], low: 30, high: 40 },
  unavailable: { states: ["unavailable"], low: 10, high: 20 },
};

export function summarizeCoverage(rows) {
  return ["paper", "concept", "combined"].map(group => {
    const items = rows.filter(row => group === "combined" || row.type === group);
    const scenario = field => Object.fromEntries(Object.entries(bands).map(([kind, { states, low, high }]) => {
      const count = items.filter(row => states.includes(row[field])).length;
      const percent = items.length ? 100 * count / items.length : null;
      const band = percent === null ? null : percent < low ? "below" : percent > high ? "above" : "within";
      return [kind, { count, percent, band }];
    }));
    return { group, total: items.length, public: scenario("public"), preview: scenario("preview") };
  });
}

function csvCell(value) {
  const s = String(value);
  return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

export function coverageReports(rows) {
  const header = ["type", "id", "title", "default_state_PUBLIC", "default_state_LOCAL_PREVIEW", "candidates", "approved_digest_status", "LOCAL-ONLY matched note titles"];
  const csv = [header, ...rows.map(r => [r.type, r.id, r.title, r.public, r.preview, r.candidates, r.digest,
    // JSON quoting also keeps spreadsheet formulas inert and preserves title boundaries.
    JSON.stringify(r.titles)])].map(row => row.map(csvCell).join(",")).join("\n") + "\n";
  const lines = ["# Reading coverage", "", "Each target contributes once, using its highest-priority reading.", ""];
  const summary = summarizeCoverage(rows);
  for (const [field, label] of [["public", "Public build"], ["preview", "If the owner approves every pending candidate"]]) {
    lines.push("## " + label, "", "| Targets | Total | Personal (40–60%) | AI overview (30–40%) | Unavailable (10–20%) |",
      "| --- | ---: | ---: | ---: | ---: |");
    for (const row of summary) {
      const cells = Object.values(row[field]).map(({ count, percent, band }) => {
        if (percent === null) return "0 (n/a)";
        return `${count} (${percent.toFixed(1)}%, ${band})`;
      });
      lines.push(`| ${row.group} | ${row.total} | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }
  return { csv, summary: lines.join("\n") };
}
