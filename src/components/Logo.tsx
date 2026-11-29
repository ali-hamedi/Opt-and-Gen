/** The mark: level sets of a loss, and a gradient-descent path into its minimum. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d2633" />
          <stop offset="1" stopColor="#111821" />
        </linearGradient>
        <linearGradient id="logo-path" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="1" stopColor="#ff4f3f" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#logo-bg)" />
      <g fill="none" stroke="#8fb8d8" strokeWidth="1.3">
        <ellipse cx="40" cy="40" rx="20" ry="13" transform="rotate(-28 40 40)" opacity=".28" />
        <ellipse cx="40" cy="40" rx="14" ry="9" transform="rotate(-28 40 40)" opacity=".42" />
        <ellipse cx="40" cy="40" rx="8.5" ry="5.4" transform="rotate(-28 40 40)" opacity=".6" />
        <ellipse cx="40" cy="40" rx="3.6" ry="2.3" transform="rotate(-28 40 40)" opacity=".85" />
      </g>
      <path d="M11 13 C 20 16, 18 27, 27 29 S 35 38, 40 40" fill="none" stroke="url(#logo-path)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="11" cy="13" r="3.2" fill="#ffb347" />
      <circle cx="27" cy="29" r="2.4" fill="#ff8a45" />
      <circle cx="40" cy="40" r="3.6" fill="#ff4f3f" stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

// A wireframe loss surface with a descent trajectory, drawn from a function
// rather than an image: two wells and a ridge, projected obliquely.
const f = (x: number, y: number) =>
  0.9 * Math.exp(-((x + 0.9) ** 2 + (y - 0.2) ** 2) / 0.55) -
  1.25 * Math.exp(-((x - 1.05) ** 2 + (y + 0.25) ** 2) / 0.45) +
  0.35 * Math.sin(1.6 * x + 0.8) * Math.cos(1.2 * y) +
  0.08 * (x * x + y * y);
const W = 1200,
  H = 520;
const proj = (x: number, y: number, z = f(x, y)): [number, number] => [W * 0.56 + x * 205 - y * 120, H * 0.56 + y * 70 + x * 18 - z * 150];
const line = (pts: [number, number][]) => "M" + pts.map(([a, b]) => a.toFixed(1) + "," + b.toFixed(1)).join("L");
const range = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

function descent(): [number, number][] {
  let x = -0.5,
    y = 0.3;
  const out: [number, number][] = [];
  for (let i = 0; i < 400; i++) {
    out.push([x, y]);
    const h = 1e-3,
      gx = (f(x + h, y) - f(x - h, y)) / (2 * h),
      gy = (f(x, y + h) - f(x, y - h)) / (2 * h);
    x -= 0.03 * gx;
    y -= 0.03 * gy;
  }
  return out;
}
const MESH = (() => {
  const xs = range(-2.4, 2.4, 34),
    ys = range(-1.6, 1.6, 22);
  return {
    rows: ys.map((y) => line(range(-2.4, 2.4, 90).map((x) => proj(x, y)))),
    cols: xs.map((x) => line(range(-1.6, 1.6, 60).map((y) => proj(x, y)))),
  };
})();
const PATH = descent();

export function LossSurface() {
  const pts = PATH.map(([x, y]) => proj(x, y));
  const marks = [0, 25, 60, 110, PATH.length - 1].map((i) => pts[i]);
  const end = pts[pts.length - 1];
  return (
    <svg className="loss-surface" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ls-path" x1="0" x2="1">
          <stop offset="0" stopColor="#ffc46b" />
          <stop offset="1" stopColor="#ff4f3f" />
        </linearGradient>
        <radialGradient id="ls-glow">
          <stop offset="0" stopColor="#ff6a3d" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff6a3d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="ls-guides">
        <circle cx={W * 0.6} cy={H * 0.48} r="235" strokeDasharray="4 7" />
        {[60, 120, 190, 270].map((r) => (
          <ellipse key={r} cx={end[0]} cy={end[1] + 60} rx={r * 1.6} ry={r * 0.32} />
        ))}
        <path d={`M${W * 0.08},${H * 0.42}H${W * 0.98}M${W * 0.78},${H * 0.95}V${H * 0.05}`} />
      </g>
      <g className="ls-mesh">
        {MESH.rows.map((d, i) => (
          <path key={"r" + i} d={d} />
        ))}
        {MESH.cols.map((d, i) => (
          <path key={"c" + i} d={d} />
        ))}
      </g>
      <circle cx={end[0]} cy={end[1]} r="70" fill="url(#ls-glow)" />
      <path className="ls-path" d={line(pts)} stroke="url(#ls-path)" />
      {marks.map(([a, b], i) => (
        <circle key={i} cx={a} cy={b} r={i === marks.length - 1 ? 7 : 4.5} className={i === marks.length - 1 ? "ls-min" : "ls-step"} />
      ))}
    </svg>
  );
}
