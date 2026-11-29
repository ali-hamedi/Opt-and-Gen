import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  cp,
  mkdir,
  readFile,
  writeFile,
  rm,
  readdir,
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  parseList,
  checkPublic,
  content,
  validateMedia,
} from "../scripts/content.mjs";
import {
  fixtureNotes,
  standalone,
  matched,
} from "./fixtures/content-vault.mjs";
import { noteSite } from "../scripts/note-site.mjs";

test("exact list rejects patterns, folders, traversal, drawings and duplicate entries", () => {
  for (const p of [
    "Math/*.md",
    "ML",
    "Math/a/../b.md",
    "Math/%2e%2e/b.md",
    "Private/a.md",
    "Math/A.excalidraw.md",
    "Math/B.md\nMath/B.md",
  ])
    assert.throws(() => parseList(p));
  assert.deepEqual(parseList("# header\nML/B.md\n\nMath/λ.md"), [
    "ML/B.md",
    "Math/λ.md",
  ]);
});
test("media registry restricts schema, note IDs and all URLs", () => {
  const raw = {
    origin: "https://media.example",
    notes: {
      a: {
        video: { url: "https://media.example/v", key: "v", type: "video/mp4" },
      },
    },
  };
  const check = (v) => validateMedia(JSON.stringify(v), new Set(["a"]));
  check(raw);
  check({ origin: "", notes: {} });
  check({ notes: {} });
  for (const origin of [
    "http://media.example",
    "https://else.example",
    "https://media.example/path",
    false,
  ])
    assert.throws(() => check({ ...raw, origin }));
  for (const patch of [
    { url: "http://media.example/v" },
    { poster: "https://else.example/p" },
    { captions: "file:" + "///x" },
    { extra: "x" },
    { type: "text/xml" },
  ])
    assert.throws(() =>
      check({
        ...raw,
        notes: { a: { video: { ...raw.notes.a.video, ...patch } } },
      }),
    );
  assert.throws(() => check({ ...raw, notes: { x: raw.notes.a } }));
});
async function setup(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "content-test-")),
    dir = path.join(root, "publication");
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp("publication", dir, { recursive: true });
  const scope = await fixtureNotes(
    root,
    JSON.parse(await readFile(path.join(dir, "catalogue.json"))),
  );
  const command = (c, ...args) => content(root, scope, c, args);
  const set = (file, value) => writeFile(path.join(dir, file), value);
  const snapshot = async () => {
    const entries = await readdir(dir, {
      recursive: true,
      withFileTypes: true,
    });
    return Object.fromEntries(
      await Promise.all(
        entries
          .filter((e) => e.isFile())
          .map(async (e) => [
            path.relative(dir, path.join(e.parentPath, e.name)),
            String(await readFile(path.join(e.parentPath, e.name))),
          ]),
      ),
    );
  };
  return { root, dir, scope, command, set, snapshot };
}
test("sync is byte-exact, atomic on refusal, idempotent and removes delisted artifacts", async (t) => {
  const { dir, scope, command, set, snapshot } = await setup(t);
  const m = await checkPublic(dir),
    n = m.notes.find((n) => n.path === standalone);
  assert.equal(m.notes.length, 2);
  assert.equal(n.drawings.length, 1);
  assert.equal(m.notes.find((n) => n.path === matched).target.id, "gptq");
  assert.deepEqual(
    await readFile(path.join(dir, "notes", n.slug + ".md")),
    await scope.read(standalone),
  );
  const before = await snapshot();
  await command("sync");
  assert.deepEqual(await snapshot(), before);
  await writeFile(
    path.join(scope.vault, standalone),
    "Changed substantive bytes.\n",
  );
  await assert.rejects(command("check"), /stale/);
  await assert.rejects(command("sync"), /stale/);
  assert.deepEqual(await snapshot(), before);
  await command("approve", standalone);
  const approved = await snapshot();
  await command("sync", "--dry-run");
  assert.deepEqual(await snapshot(), approved);
  await command("sync");
  await checkPublic(dir);
  await set("notes.txt", standalone + "\n" + matched + "\nMath/Absent.md\n");
  const missing = await snapshot();
  await assert.rejects(command("sync"));
  assert.deepEqual(await snapshot(), missing);
  await assert.rejects(checkPublic(dir));
  await set("notes.txt", matched + "\n");
  await assert.rejects(checkPublic(dir));
  await command("sync");
  const after = await checkPublic(dir);
  assert.equal(after.notes.length, 1);
  const end = await snapshot();
  assert(!Object.values(end).some((v) => v.includes(n.slug)));
  await set("notes/" + after.notes[0].slug + ".md", "tampered");
  await assert.rejects(checkPublic(dir), /differs/);
});
test("ledger classification uses exact folded filenames and holds ambiguous, unsafe and empty notes", async (t) => {
  const { dir, scope, command, set, snapshot } = await setup(t);
  for (const [p, s] of Object.entries({
    "Math/Gram-matrix.md": "Substantive prose.",
    "ML/GraM matrix.md": "Conflicting title.",
    "Math/Estimator risk and shift lab.md": "Queued prose.",
    "Math/Rate distortion and lossy coding.md": "Old draft.",
    "Math/Heading.md": "# Heading\n## Another heading",
    "Math/SGD momentum and Adam.md": "Completed prose.",
    "Math/Blob.pdf": "Attachment",
    "Math/Credential.md": "password: secret",
    "Math/SGD momentum Adams.md": "Similar title.",
  }))
    await writeFile(path.join(scope.vault, p), s);
  const items = await command("inventory", "--json"),
    by = new Map(items.map((i) => [i.path, i.eligibility]));
  const consent = JSON.parse(
    await readFile(path.join(dir, "content-authorization.json")),
  );
  await set(
    "content-authorization.json",
    JSON.stringify({ ...consent, batchUsed: false }),
  );
  for (const [p, status] of [
    ["Gram-matrix.md", "blocked"],
    ["Estimator risk and shift lab.md", "queued"],
    ["Rate distortion and lossy coding.md", "interrupted"],
    ["Heading.md", "stub"],
    ["SGD momentum and Adam.md", "completed"],
    ["Blob.pdf", "blocked"],
    ["Credential.md", "blocked"],
    ["SGD momentum Adams.md", "unlisted"],
  ]) {
    assert.equal(by.get("Math/" + p), status);
    if (!["completed", "unlisted"].includes(status)) {
      await set("notes.txt", standalone + "\nMath/" + p);
      const before = await snapshot();
      await assert.rejects(
        command("approve", "--batch"),
        /Ineligible|Invalid note path/,
      );
      assert.deepEqual(before, await snapshot());
    }
  }
  await set("notes.txt", "Math/SGD momentum Adams.md");
  await assert.rejects(command("sync"), /approval-needed/);
  await set("content-authorization.json", JSON.stringify(consent));
  const plugin = await (async () => {
    await set("notes.txt", matched + "\n" + standalone);
    return noteSite(dir, "/base/");
  })();
  const payload = await plugin.load(plugin.resolveId("virtual:personal-notes"));
  assert(!payload.includes("Math/Lattice"));
  assert.match(payload, /tesseralstep/);
});

test("drawing edits need fresh consent and the batch permission cannot be replayed", async (t) => {
  const { scope, command, snapshot } = await setup(t);
  await assert.rejects(command("approve", "--batch"), /one nonempty release/);
  const file = "Math/Lattice.excalidraw.md";
  const drawing = String(await scope.read(file)).replace(
    '"width":90',
    '"width":80',
  );
  await writeFile(path.join(scope.vault, file), drawing);
  const before = await snapshot();
  await assert.rejects(command("sync"), /Drawing approval-needed/);
  await assert.rejects(command("check"), /Drawing approval-needed/);
  assert.deepEqual(await snapshot(), before);
  await command("approve", standalone);
  await command("sync");
  await command("check");
});

test("sync prunes mapped media and excludes drawing syntax inside code examples", async (t) => {
  const { dir, scope, command, set } = await setup(t);
  const note = (await checkPublic(dir)).notes.find(
    (n) => n.path === standalone,
  );
  await set(
    "media.yml",
    JSON.stringify({
      origin: "https://media.example",
      notes: {
        [note.id]: {
          video: {
            key: "math.mp4",
            url: "https://media.example/math.mp4",
            type: "video/mp4",
          },
        },
      },
    }),
  );
  await writeFile(
    path.join(scope.vault, standalone),
    "# Lattice walk\nExample: `![[Lattice.excalidraw]]`.\n",
  );
  await command("approve", standalone);
  await command("sync");
  const updated = (await checkPublic(dir)).notes.find((n) => n.id === note.id);
  assert.deepEqual(updated.drawings, []);
  await set("notes.txt", matched + "\n");
  await command("sync");
  assert.deepEqual(
    validateMedia(
      await readFile(path.join(dir, "media.yml"), "utf8"),
      new Set(),
    ).notes,
    {},
  );
});
const LOCAL = ["file:", "", "", "home", "someone"].join("/");
test("local file links are removed from the public snapshot; the approval still pins the source bytes", async (t) => {
  const { dir, scope, command, set } = await setup(t);
  const { sanitize } = await import("../scripts/content.mjs");
  const linked = "Math/Linked media.md";
  const source =
    "---\nvideo: \"" + LOCAL + "/Obsidian%20Vault/assets/videos/Fm.mp4\"\n---\n# Linked media\nThe walk is animated [here](" + LOCAL + "/Obsidian%20Vault/assets/videos/LatticeWalk.mp4) " +
    "and derived in a [paper](<" + LOCAL + "/Obsidian Vault/assets/additional-pdfs/x.pdf>). " +
    "![frame](" + LOCAL + "/Obsidian%20Vault/assets/animation%20videos/Frame.mp4) Plain " + LOCAL.slice(0, 7) + "/tmp/a.txt end. $d=1$ steps.\n";
  await writeFile(path.join(scope.vault, linked), source);
  assert.deepEqual(sanitize(source).videos, ["Fm.mp4", "Frame.mp4", "LatticeWalk.mp4"]);
  assert.match(sanitize(source).text, /^---\nvideo: ""\n---\n/);
  await set("notes.txt", [linked, matched, standalone].sort().join("\n") + "\n");
  await command("approve", linked);
  await command("sync");
  const m = await checkPublic(dir);
  const n = m.notes.find((x) => x.path === linked);
  const snap = String(await readFile(path.join(dir, "notes", n.slug + ".md")));
  assert.doesNotMatch(snap, /file:|\/home\/|someone|assets\//);
  assert.match(snap, /animated here and derived in a paper\./);
  assert.deepEqual(n.videos, ["Fm.mp4", "Frame.mp4", "LatticeWalk.mp4"]);
  assert.equal(n.digest, (await import("node:crypto")).createHash("sha256").update(source).digest("hex"));
  await command("check");
  // A snapshot carrying a local link again is refused by the public check.
  await set("notes/" + n.slug + ".md", snap + "[x](" + LOCAL + "/y)\n");
  await assert.rejects(checkPublic(dir));
});
