// LZ-String base64 stores variable-width dictionary codes least-significant
// bit first, packed into base64 digits most-significant bit first.
export function decompressFromBase64(input) {
  const digits =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const data = input.replace(/\s/g, "").replace(/=+$/, "");
  if (data.length > 4_000_000 || /[^A-Za-z0-9+/]/.test(data))
    throw Error("Invalid compressed drawing");
  let bit = 0;
  const read = (width) => {
    let value = 0;
    for (let i = 0; i < width; i++, bit++) {
      if (bit >= data.length * 6) throw Error("Truncated drawing");
      value +=
        ((digits.indexOf(data[Math.floor(bit / 6)]) >> (5 - (bit % 6))) & 1) *
        2 ** i;
    }
    return value;
  };
  const first = read(2);
  if (first === 2) return "";
  if (first > 2) throw Error("Invalid drawing");
  let prev = String.fromCharCode(read(first ? 16 : 8));
  const dict = [null, null, null, prev],
    output = [prev];
  let width = 3,
    remaining = 4,
    size = 1;
  function advance() {
    if (--remaining === 0) {
      remaining = 2 ** width;
      width++;
    }
  }
  for (;;) {
    let code = read(width);
    if (code === 2) return output.join("");
    if (code < 2) {
      dict.push(String.fromCharCode(read(code ? 16 : 8)));
      code = dict.length - 1;
      advance();
    }
    const entry = code === dict.length ? prev + prev[0] : dict[code];
    if (!entry || (size += entry.length) > 8_000_000)
      throw Error("Invalid or oversized drawing");
    output.push(entry);
    dict.push(prev + entry[0]);
    prev = entry;
    advance();
  }
}

const escape = (text) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
function color(value, fallback) {
  if (typeof value !== "string" || !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value))
    return fallback;
  return /^#(?:000|000000|1e1e1e)$/i.test(value) ? "currentColor" : value;
}
export function exportDrawing(source) {
  const block =
    /^## Drawing\s+\x60\x60\x60(json|compressed-json)[^\S\n]*\n([\s\S]*?)^\x60\x60\x60/m.exec(
      source.replace(/\r/g, ""),
    );
  if (!block) throw Error("Missing drawing block");
  const raw = block[1] === "json" ? block[2] : decompressFromBase64(block[2]);
  let elements;
  try {
    elements = JSON.parse(raw)?.elements;
  } catch {
    throw Error("Invalid drawing JSON");
  }
  if (!Array.isArray(elements) || elements.length > 100000)
    throw Error("Invalid drawing elements");
  const shapes = [];
  let skipped = 0,
    left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  function bound(x, y) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const finite = (n) =>
    typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1e6;
  for (const e of elements) {
    if (e?.isDeleted) continue;
    if (
      !e ||
      e.link ||
      ![e.x, e.y, e.width, e.height].every(finite) ||
      e.width < 0 ||
      e.height < 0
    ) {
      skipped++;
      continue;
    }
    const { x, y, width: w, height: h } = e;
    const stroke = color(e.strokeColor, "currentColor"),
      fill =
        e.backgroundColor === "transparent"
          ? "none"
          : color(e.backgroundColor, "none");
    const style = `stroke="${stroke}" fill="${fill}" stroke-width="${Math.min(20, Math.max(1, Number(e.strokeWidth) || 1))}"`;
    switch (e.type) {
      case "rectangle":
        shapes.push(
          `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${style}/>`,
        );
        break;
      case "ellipse":
        shapes.push(
          `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" ${style}/>`,
        );
        break;
      case "diamond":
        shapes.push(
          `<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" ${style}/>`,
        );
        break;
      case "line":
      case "freedraw":
      case "arrow": {
        if (
          !Array.isArray(e.points) ||
          e.points.length < 2 ||
          !e.points.every(
            (p) => Array.isArray(p) && p.length === 2 && p.every(finite),
          )
        ) {
          skipped++;
          continue;
        }
        const points = e.points.map(([a, b]) => [x + a, y + b]);
        for (const [a, b] of points) bound(a, b);
        shapes.push(
          `<polyline points="${points.map((p) => p.join(",")).join(" ")}" stroke="${stroke}" fill="none" stroke-width="${Math.min(20, Math.max(1, Number(e.strokeWidth) || 1))}"/>`,
        );
        if (e.type === "arrow") {
          const [a, b] = points.at(-1),
            [c, d] = points.at(-2),
            angle = Math.atan2(b - d, a - c);
          const head = [angle - 0.5, angle + 0.5].map((t) => [
            a - 10 * Math.cos(t),
            b - 10 * Math.sin(t),
          ]);
          shapes.push(
            `<polygon points="${a},${b} ${head.map((p) => p.join(",")).join(" ")}" fill="${stroke}"/>`,
          );
        }
        break;
      }
      case "text": {
        const size = Math.min(256, Math.max(1, Number(e.fontSize) || 20));
        const lines = String(e.text ?? "").split("\n");
        shapes.push(
          `<text fill="${stroke}" font-size="${size}">${lines.map((s, i) => `<tspan x="${x}" y="${y + size * (1 + i * 1.25)}">${escape(s)}</tspan>`).join("")}</text>`,
        );
        bound(x + w, y + size * lines.length * 1.25);
        break;
      }
      default:
        skipped++;
        continue;
    }
    bound(x, y);
    bound(x + w, y + h);
  }
  const view = shapes.length
    ? [left - 12, top - 12, right - left + 24, bottom - top + 24]
    : [0, 0, 1, 1];
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(" ")}">${shapes.join("")}</svg>\n`,
    skipped,
    rendered: shapes.length,
  };
}
