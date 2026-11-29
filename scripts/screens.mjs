// Capture a screenshot matrix from an existing build.
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { prefix, serveDist } from "./serve-dist.mjs";

const routes = [
  { name: "home", route: "" },
  { name: "graph-overview", route: "graph" },
  { name: "graph-lth", route: "graph?p=lth" },
  { name: "papers", route: "papers" },
  { name: "notes", route: "notes" },
  { name: "hub", route: "hub" },
  { name: "long-reading", route: "papers/lth?r=lth-notes", reader: true },
  { name: "concept", route: "concepts/capacity", reader: true },
  { name: "unavailable-paper", route: "papers/grokking", reader: true },
  { name: "404", route: "screenshot-page-not-found" },
];
const widths = [1440, 1024, 768, 390];
const themes = ["light", "dark"];

async function capture(dist, output) {
  const { server, origin } = await serveDist(dist);
  const files = [];
  let issues = 0;
  let browser;
  try {
    await mkdir(output, { recursive: true });
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_BIN ?? "/usr/bin/chromium",
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    for (const width of widths) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height: width === 390 ? 844 : 1000 },
          colorScheme: theme,
          reducedMotion: "reduce",
        });
        try {
          for (const { name, route, reader } of routes) {
            const page = await context.newPage();
            const label = `${name}-${width}-${theme}`;
            const report = (message) => {
              issues++;
              console.error(`${label}: ${message}`);
            };
            page.on("pageerror", (error) => report(`page error: ${error.message}`));
            try {
              await page.goto(origin + prefix + route);
              await page.locator("h1").first().waitFor();
              if (reader) {
                await page.locator(".prose-body, .reading-none").first().waitFor();
                await page.locator(".math-pending").first().waitFor({ state: "detached", timeout: 30000 });
              }
              if (name === "long-reading" && !(await page.locator(".prose-body").count()))
                report("long reading unavailable in this artifact; use the fixture build for this route");
              // Render offscreen prose for the full-page capture and load its figures.
              await page.addStyleTag({ content: ".prose-body > * { content-visibility: visible !important; }" });
              const overflow = await page.evaluate(async () => {
                for (const img of document.images) img.loading = "eager";
                await Promise.allSettled([...document.images].map((img) => img.decode()));
                await document.fonts.ready;
                return document.documentElement.scrollWidth - document.documentElement.clientWidth;
              });
              if (overflow > 0) report(`horizontal overflow of ${overflow}px`);
              const filename = `${label}.png`;
              await page.screenshot({ path: path.join(output, filename), fullPage: true, animations: "disabled" });
              files.push(filename);
            } catch (error) {
              report(`capture failed: ${error.message}`);
            } finally {
              await page.close();
            }
          }
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser?.close();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
  if (files.length) {
    const sheet = spawnSync("montage", [
      "-font", "DejaVu-Sans", "-pointsize", "11", "-label", "%f",
      ...files, "-thumbnail", "240x180", "-tile", "5x", "-geometry", "240x200+6+6", "contact-sheet.png",
    ], { cwd: output, encoding: "utf8" });
    if (sheet.error?.code === "ENOENT") console.log("ImageMagick montage is unavailable.");
    else if (sheet.error || sheet.status !== 0) {
      issues++;
      console.error("Contact sheet failed:", sheet.error?.message ?? sheet.stderr.trim());
    } else console.log("Contact sheet:", path.join(output, "contact-sheet.png"));
  }
  console.log(`${files.length}/${routes.length * widths.length * themes.length} screenshots in ${output}; ${issues} issues.`);
  return issues ? 1 : 0;
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--help") {
  console.log("Usage: node scripts/screens.mjs <dist-dir> <output-dir>");
} else if (args.length !== 2) {
  console.error("Usage: node scripts/screens.mjs <dist-dir> <output-dir>");
  process.exitCode = 1;
} else {
  try {
    process.exitCode = await capture(...args);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
