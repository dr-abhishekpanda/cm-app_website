/* Small SVG plots drawn in EWS colours (classes in app.css). No chart library: offline and light.
 * Each plot measures its box and draws at that width, so labels keep their size on a phone. */
import { useRef, useState, useLayoutEffect } from 'preact/hooks';
import { count, sig } from '../engine/format.js';

/** The width of a box in px, for a picture whose text keeps its size. */
export function useWidth(fallback = 640) {
  const ref = useRef(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => { const v = Math.round(el.getBoundingClientRect().width); if (v > 0) setW(v); };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const heightFor = (w, max) => Math.round(Math.max(170, Math.min(max, w * 0.4)));

export function DensityPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><DensitySvg {...props} width={w} height={heightFor(w, 230)} /></div>;
}

export function BarPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><BarSvg {...props} width={w} height={heightFor(w, 220)} /></div>;
}

export function niceTicks(min, max, count = 6) {
  if (!(max > min)) return [min];
  const span = max - min;
  const step0 = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(step0));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/**
 * A density curve with shaded regions and marker lines.
 * regions: [{ from, to, hot }]; marks: [{ x, label }]
 */
function DensitySvg({ pdf, xmin, xmax, regions = [], marks = [], label, width, height }) {
  const pad = { l: 14, r: 14, t: 18, b: 30 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const N = 260;
  const xs = Array.from({ length: N + 1 }, (_, i) => xmin + ((xmax - xmin) * i) / N);
  const raw = xs.map((x) => pdf(x));
  // Densities that are infinite at the boundary (chi-square with 1 df) are clipped to the visible peak.
  const skip = (xmax - xmin) * 0.015;
  let ymax = 0;
  raw.forEach((y, i) => { if (Number.isFinite(y) && xs[i] - xmin > skip) ymax = Math.max(ymax, y); });
  if (!(ymax > 0)) ymax = 1;
  ymax *= 1.08;
  const X = (x) => pad.l + ((x - xmin) / (xmax - xmin)) * W;
  const Y = (y) => pad.t + H - (Math.min(Number.isFinite(y) ? y : ymax, ymax) / ymax) * H;
  const curve = xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(2)},${Y(raw[i]).toFixed(2)}`).join('');
  const area = (from, to) => {
    const a = Math.max(xmin, from), b = Math.min(xmax, to);
    if (!(b > a)) return '';
    const pts = [];
    const n = 120;
    for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; pts.push(`${X(x).toFixed(2)},${Y(pdf(x)).toFixed(2)}`); }
    return `M${X(a).toFixed(2)},${Y(0).toFixed(2)}L${pts.join('L')}L${X(b).toFixed(2)},${Y(0).toFixed(2)}Z`;
  };
  const ticks = niceTicks(xmin, xmax, width < 420 ? 4 : 7);
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {regions.map((r) => <path class={`area${r.hot ? ' hot' : ''}`} d={area(r.from, r.to)} />)}
      <path class="curve" d={curve} />
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={Y(0)} y2={Y(0)} />
      {ticks.map((t) => [
        <line class="axis" x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(0) + 4} />,
        <text class="tick" x={X(t)} y={Y(0) + 16} text-anchor="middle">{sig(t, 3)}</text>,
      ])}
      {marks.filter((m) => m.x >= xmin && m.x <= xmax).map((m, i) => [
        <line class="mark" x1={X(m.x)} x2={X(m.x)} y1={pad.t - 4} y2={Y(0)} />,
        <text class="lab" x={X(m.x) + (X(m.x) > width * 0.75 ? -5 : 5)} y={pad.t + 8 + i * 13}
          text-anchor={X(m.x) > width * 0.75 ? 'end' : 'start'}>{m.label}</text>,
      ])}
    </svg>
  );
}

/** Bars for a discrete distribution; hot(k) marks the bars in the event of interest. */
function BarSvg({ ks, ps, hot = () => false, label, width, height }) {
  const pad = { l: 14, r: 14, t: 14, b: 30 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const pmax = Math.max(...ps, 1e-12) * 1.08;
  const n = ks.length;
  const bw = W / Math.max(n, 1);
  const every = Math.ceil(n / (width < 420 ? 6 : 12));
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {ks.map((k, i) => {
        const h = (ps[i] / pmax) * H;
        return <rect class={`bar${hot(k) ? ' hot' : ''}`} x={pad.l + i * bw + bw * 0.12} y={pad.t + H - h} width={Math.max(1, bw * 0.76)} height={h} />;
      })}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {ks.map((k, i) => (i % every === 0 ? <text class="tick" x={pad.l + i * bw + bw / 2} y={pad.t + H + 16} text-anchor="middle">{k}</text> : null))}
    </svg>
  );
}

/* -------------------------------------------------- distribution plots --- */

function binEdges(x) {
  const n = x.length;
  let lo = Math.min(...x), hi = Math.max(...x);
  if (lo === hi) { lo -= 0.5; hi += 0.5; }
  const k = Math.max(5, Math.min(30, Math.ceil(Math.log2(n) + 1)));
  const raw = (hi - lo) / k;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const start = Math.floor(lo / step) * step;
  const edges = [];
  for (let e = start; e <= hi + step * 1e-9; e += step) edges.push(Number(e.toPrecision(12)));
  if (edges[edges.length - 1] <= hi) edges.push(Number((edges[edges.length - 1] + step).toPrecision(12)));
  return edges;
}

/** Histogram of counts, with a fitted normal curve scaled to counts when `normal` is set. */
export function Histogram(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><HistSvg {...props} width={w} height={heightFor(w, 220)} /></div>;
}

function HistSvg({ x, label, normal: fit, unit = '', width, height }) {
  const pad = { l: 34, r: 12, t: 12, b: 30 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const edges = binEdges(x);
  const counts = new Array(edges.length - 1).fill(0);
  for (const v of x) {
    let i = Math.floor((v - edges[0]) / (edges[1] - edges[0]));
    i = Math.max(0, Math.min(counts.length - 1, i));
    counts[i]++;
  }
  const step = edges[1] - edges[0];
  let ymax = Math.max(...counts);
  let curve = null;
  if (fit && x.length > 2) {
    const m = x.reduce((a, b) => a + b, 0) / x.length;
    const s = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1));
    if (s > 0) {
      const f = (u) => (x.length * step * Math.exp(-0.5 * ((u - m) / s) ** 2)) / (s * Math.sqrt(2 * Math.PI));
      ymax = Math.max(ymax, f(m));
      curve = f;
    }
  }
  ymax *= 1.08;
  const X = (u) => pad.l + ((u - edges[0]) / (edges[edges.length - 1] - edges[0])) * W;
  const Y = (c) => pad.t + H - (c / ymax) * H;
  const xt = niceTicks(edges[0], edges[edges.length - 1], width < 420 ? 4 : 7);
  const yt = niceTicks(0, ymax, 4).filter((t) => Number.isInteger(t));
  let path = '';
  if (curve) {
    const N = 120;
    for (let i = 0; i <= N; i++) { const u = edges[0] + ((edges[edges.length - 1] - edges[0]) * i) / N; path += `${i ? 'L' : 'M'}${X(u).toFixed(1)},${Y(curve(u)).toFixed(1)}`; }
  }
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {yt.map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{t}</text></g>)}
      {counts.map((c, i) => <rect class="bar" x={X(edges[i]) + 0.5} y={Y(c)} width={Math.max(0.5, X(edges[i + 1]) - X(edges[i]) - 1)} height={pad.t + H - Y(c)} />)}
      {curve ? <path class="curve" d={path} /> : null}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {xt.map((t) => <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{sig(t, 4)}{unit}</text>)}
    </svg>
  );
}

/** Box plots for one or more groups: median, quartiles, whiskers to 1.5 IQR, outliers as dots, mean as a cross. */
export function BoxPlot(props) {
  const [ref, w] = useWidth();
  const k = props.groups.length;
  return <div class="plotbox" ref={ref}><BoxSvg {...props} width={w} height={Math.max(170, Math.min(260, 120 + k * 10))} /></div>;
}

function q7(s, p) { const h = (s.length - 1) * p; const lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]); }

function BoxSvg({ groups, labels, label, width, height }) {
  const pad = { l: 40, r: 12, t: 12, b: 34 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const all = groups.flat();
  let lo = Math.min(...all), hi = Math.max(...all);
  if (lo === hi) { lo -= 1; hi += 1; }
  const padY = (hi - lo) * 0.06;
  lo -= padY; hi += padY;
  const Y = (v) => pad.t + H - ((v - lo) / (hi - lo)) * H;
  const slot = W / groups.length;
  const bw = Math.min(56, slot * 0.5);
  const yt = niceTicks(lo, hi, 5);
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {yt.map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{sig(t, 4)}</text></g>)}
      {groups.map((g, i) => {
        if (!g.length) return null;
        const s = Float64Array.from(g).sort();
        const q1 = q7(s, 0.25), md = q7(s, 0.5), q3 = q7(s, 0.75), iqr = q3 - q1;
        const wlo = s.find((v) => v >= q1 - 1.5 * iqr), whi = [...s].reverse().find((v) => v <= q3 + 1.5 * iqr);
        const out = g.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr);
        const mean = g.reduce((a, b) => a + b, 0) / g.length;
        const cx = pad.l + slot * (i + 0.5);
        return (
          <g>
            <line class="whisker" x1={cx} x2={cx} y1={Y(wlo)} y2={Y(q1)} />
            <line class="whisker" x1={cx} x2={cx} y1={Y(q3)} y2={Y(whi)} />
            <line class="whisker" x1={cx - bw / 4} x2={cx + bw / 4} y1={Y(wlo)} y2={Y(wlo)} />
            <line class="whisker" x1={cx - bw / 4} x2={cx + bw / 4} y1={Y(whi)} y2={Y(whi)} />
            <rect class="box" x={cx - bw / 2} y={Y(q3)} width={bw} height={Math.max(1, Y(q1) - Y(q3))} />
            <line class="median" x1={cx - bw / 2} x2={cx + bw / 2} y1={Y(md)} y2={Y(md)} />
            <path class="meanmark" d={`M${cx - 4},${Y(mean) - 4}L${cx + 4},${Y(mean) + 4}M${cx - 4},${Y(mean) + 4}L${cx + 4},${Y(mean) - 4}`} />
            {out.map((v) => <circle class="outlier" cx={cx} cy={Y(v)} r="2.6" />)}
            <text class="tick" x={cx} y={pad.t + H + 16} text-anchor="middle">{String(labels?.[i] ?? i + 1).slice(0, 14)}</text>
            <text class="tick" x={cx} y={pad.t + H + 28} text-anchor="middle">n = {g.length}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Values as dots on a line, piled up where they repeat, with marked places such as the mean and the median: marks [{ x, label }]. */
export function DotPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><DotSvg {...props} width={w} height={props.height || 96 + 15 * (props.marks || []).length} /></div>;
}

function DotSvg({ x, marks = [], label, xmin, xmax, unit = '', width, height }) {
  const pad = { l: 14, r: 14, t: 8 + 15 * marks.length, b: 30 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b, base = pad.t + H;
  const lo = xmin ?? Math.min(...x), hi = xmax ?? Math.max(...x);
  const X = (v) => pad.l + ((v - lo) / (hi - lo || 1)) * W;
  const piles = new Map();
  const r = Math.min(5, W / 60);
  // The label of one mark must not be crossed by the line of another: the outermost mark gets the top row.
  const toRight = marks.every((m) => X(m.x) <= pad.l + W * 0.7);
  const rows = [...marks].sort((a, b) => (toRight ? a.x - b.x : b.x - a.x));
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {x.map((v) => { const k = piles.get(v) || 0; piles.set(v, k + 1); return <circle class="pt" cx={X(v)} cy={base - r - 2 - k * (2 * r + 1.5)} r={r} />; })}
      {rows.map((m, i) => {
        const cx = X(m.x), right = !toRight && cx > pad.l + W * 0.45;
        return (
          <g>
            <line class={m === marks[0] ? 'mark' : 'ref'} x1={cx} x2={cx} y1={4 + 15 * i} y2={base} />
            <text class="lab" x={cx + (right ? -6 : 6)} y={14 + 15 * i} text-anchor={right ? 'end' : 'start'}>{m.label}</text>
          </g>
        );
      })}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={base} y2={base} />
      {niceTicks(lo, hi, width < 420 ? 5 : 8).map((t) => <text class="tick" x={X(t)} y={base + 16} text-anchor="middle">{sig(t, 4)}{unit}</text>)}
    </svg>
  );
}

/** Normal Q-Q plot: sorted values against normal quantiles, with a line through the quartiles. */
export function QQPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><QQSvg {...props} width={w} height={heightFor(w, 230)} /></div>;
}

let qqCount = 0;
function QQSvg({ x, label, ppf, width, height }) {
  const cid = useRef(`qq${++qqCount}`).current;
  const pad = { l: 40, r: 12, t: 12, b: 30 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const s = Float64Array.from(x).sort();
  const n = s.length;
  const z = Array.from(s, (_, i) => ppf((i + 1 - 0.375) / (n + 0.25)));
  const zlo = Math.min(-2.5, z[0]), zhi = Math.max(2.5, z[n - 1]);
  let lo = s[0], hi = s[n - 1];
  if (lo === hi) { lo -= 1; hi += 1; }
  const X = (v) => pad.l + ((v - zlo) / (zhi - zlo)) * W;
  const Y = (v) => pad.t + H - ((v - lo) / (hi - lo)) * H;
  const q1 = q7(s, 0.25), q3 = q7(s, 0.75), z1 = ppf(0.25), z3 = ppf(0.75);
  const slope = (q3 - q1) / (z3 - z1), icpt = q1 - slope * z1;
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      <defs><clipPath id={cid}><rect x={pad.l} y={pad.t} width={W} height={H} /></clipPath></defs>
      {niceTicks(lo, hi, 5).map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{sig(t, 4)}</text></g>)}
      <line class="ref" clip-path={`url(#${cid})`} x1={X(zlo)} y1={Y(icpt + slope * zlo)} x2={X(zhi)} y2={Y(icpt + slope * zhi)} />
      {Array.from(s, (v, i) => <circle class="pt" cx={X(z[i])} cy={Y(v)} r="2.4" />)}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {niceTicks(zlo, zhi, 6).map((t) => <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{sig(t, 2)}</text>)}
    </svg>
  );
}

/** Bars of counts, one for each day or week, with a fitted curve over them. */
export function CountsPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><CountsSvg {...props} width={w} height={heightFor(w, 230)} /></div>;
}

function CountsSvg({ counts, fitted, step = 1, label, xLabel, yLabel, width, height }) {
  const pad = { l: 44, r: 14, t: 12, b: 40 }, W = width - pad.l - pad.r, H = height - pad.t - pad.b, n = counts.length, bw = W / n;
  const yt = niceTicks(0, Math.max(1, ...counts, ...fitted), 4).filter((t) => Number.isInteger(t)), top = Math.max(1, ...counts, ...fitted, yt[yt.length - 1] || 1);
  const X = (i) => pad.l + (i + 0.5) * bw, Y = (v) => pad.t + H - (v / top) * H, every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(W / 34))));
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {yt.map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{count(t)}</text></g>)}
      {counts.map((c, i) => (c > 0 ? <rect class="bar" x={pad.l + i * bw + bw * 0.1} y={Y(c)} width={Math.max(1, bw * 0.8)} height={pad.t + H - Y(c)} /> : null))}
      <path d={fitted.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')} fill="none" stroke="var(--accent)" stroke-width="2.5" />
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {counts.map((c, i) => (i % every ? null : <text class="tick" x={X(i)} y={pad.t + H + 16} text-anchor="middle">{i * step}</text>))}
      <text class="lab" x={pad.l + W / 2} y={height - 4} text-anchor="middle">{xLabel}</text>
      <text class="lab" x={12} y={pad.t + H / 2} text-anchor="middle" transform={`rotate(-90 12 ${pad.t + H / 2})`}>{yLabel}</text>
    </svg>
  );
}

/** Horizontal bars of percentages with 95% CI whiskers, for categories or proportions by group. max: the end of the axis, in per cent. */
export function PercentBars(props) {
  const [ref, w] = useWidth();
  const k = props.items.length;
  return <div class="plotbox" ref={ref}><PctSvg {...props} width={w} height={24 + k * 30} /></div>;
}

function PctSvg({ items, label, max = 100, width, height }) {
  const pad = { l: Math.min(150, width * 0.4), r: 54, t: 6, b: 18 };
  const W = width - pad.l - pad.r, room = Math.max(6, Math.floor((pad.l - 8) / 6.95)), name = (t) => (String(t).length > room ? `${String(t).slice(0, room - 1).trimEnd()}\u2026` : String(t));
  const X = (p) => pad.l + (Math.min(p, max) / max) * W;
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {[0, max / 4, max / 2, (3 * max) / 4, max].map((t) => <g><line class="grid" x1={X(t)} x2={X(t)} y1={pad.t} y2={height - pad.b} /><text class="tick" x={X(t)} y={height - 4} text-anchor="middle">{t}%</text></g>)}
      {items.map((it, i) => {
        const y = pad.t + i * 30 + 6;
        return (
          <g>
            <text class="lab" x={pad.l - 8} y={y + 12} text-anchor="end">{name(it.label)}</text>
            <rect class="bar hot" x={X(0)} y={y} width={Math.max(1, X(it.pct) - X(0))} height="18" />
            {it.ci ? <line class="whisker" x1={X(it.ci[0])} x2={X(it.ci[1])} y1={y + 9} y2={y + 9} /> : null}
            <text class="lab" x={X(max) + 6} y={y + 13}>{it.pct.toFixed(1)}%</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Scatter plot with an optional least-squares line. */
export function ScatterPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><ScatterSvg {...props} width={w} height={heightFor(w, 260)} /></div>;
}

function ScatterSvg({ x, y, label, xLabel, yLabel, line, width, height }) {
  const pad = { l: 44, r: 12, t: 12, b: 40 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  let x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
  if (x0 === x1) { x0 -= 1; x1 += 1; }
  if (y0 === y1) { y0 -= 1; y1 += 1; }
  const px = (x1 - x0) * 0.05, py = (y1 - y0) * 0.06;
  x0 -= px; x1 += px; y0 -= py; y1 += py;
  const X = (v) => pad.l + ((v - x0) / (x1 - x0)) * W;
  const Y = (v) => pad.t + H - ((v - y0) / (y1 - y0)) * H;
  let fit = null;
  if (line && x.length > 2) {
    const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
    const b = sxy / sxx, a = my - b * mx;
    fit = [a + b * x0, a + b * x1];
  }
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {niceTicks(y0, y1, 5).map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{sig(t, 4)}</text></g>)}
      {x.map((v, i) => <circle class="pt" cx={X(v)} cy={Y(y[i])} r="2.6" />)}
      {fit ? <line class="ref" x1={X(x0)} y1={Y(fit[0])} x2={X(x1)} y2={Y(fit[1])} /> : null}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {niceTicks(x0, x1, width < 420 ? 4 : 7).map((t) => <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{sig(t, 4)}</text>)}
      {xLabel ? <text class="lab" x={pad.l + W / 2} y={height - 4} text-anchor="middle">{xLabel}</text> : null}
      {yLabel ? <text class="lab" x={12} y={pad.t + H / 2} text-anchor="middle" transform={`rotate(-90 12 ${pad.t + H / 2})`}>{yLabel}</text> : null}
    </svg>
  );
}

/** The top of an axis whose quarters are round numbers. */
export const axisTop = (v) => { const m = 10 ** Math.floor(Math.log10(v)); return m * [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 6, 8, 10].find((f) => f * m >= v * 0.9999); };

/** A single curve y(x) with an optional horizontal target line and a marked point. */
export function LinePlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><LineSvg {...props} width={w} height={heightFor(w, 220)} /></div>;
}

/* `others` adds lines, [{ ys, label }], and then `name` is the first one's name in the key below the plot. */
function LineSvg({ xs, ys, name, others = [], label, xLabel, yLabel, target, mark, yMax = 1, yFmt = (v) => `${Math.round(v * 100)}%`, width, height }) {
  const pad = { l: 44, r: 14, t: 12, b: 40 }, key = others.length ? [{ label: name }, ...others] : [], DASH = ['none', '6 4', '2 3', '9 3 2 3'];
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const x0 = xs[0], x1 = xs[xs.length - 1];
  const X = (v) => pad.l + ((v - x0) / (x1 - x0 || 1)) * W;
  const Y = (v) => pad.t + H - (Math.max(0, Math.min(yMax, v)) / yMax) * H;
  // Labels under the axis: as many as fit beside each other.
  const ticks = niceTicks(x0, x1, width < 420 ? 4 : 7), say = (t) => (x1 >= 10000 ? count(t) : sig(t, 4)), every = ticks.length < 2 ? 1 : Math.ceil((6.8 * Math.max(...ticks.map((t) => say(t).length)) + 8) / (X(ticks[1]) - X(ticks[0])));
  const line = (v) => xs.map((x, i) => (v[i] == null ? '' : `${i && v[i - 1] != null ? 'L' : 'M'}${X(x).toFixed(1)},${Y(v[i]).toFixed(1)}`)).join('');
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height + (key.length ? 18 * key.length + 8 : 0)}`} role="img" aria-label={label}>
      <title>{label}</title>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t * yMax)} y2={Y(t * yMax)} /><text class="tick" x={pad.l - 6} y={Y(t * yMax) + 4} text-anchor="end">{yFmt(t * yMax)}</text></g>)}
      {target != null ? <line class="ref" x1={pad.l} x2={pad.l + W} y1={Y(target)} y2={Y(target)} /> : null}
      {others.map((o, i) => <path d={line(o.ys)} fill="none" stroke={seriesColour(i + 1)} stroke-width="2" stroke-dasharray={DASH[(i + 1) % 4]} />)}
      <path class="curve" d={line(ys)} />
      {mark ? <g><line class="mark" x1={X(mark.x)} x2={X(mark.x)} y1={pad.t} y2={pad.t + H} /><circle class="pt" cx={X(mark.x)} cy={Y(mark.y)} r="4" /><text class="lab" x={X(mark.x) + (X(mark.x) > pad.l + W * 0.7 ? -6 : 6)} y={others.length || mark.y > 0.6 * yMax ? pad.t + H - 7 : pad.t + 12} text-anchor={X(mark.x) > pad.l + W * 0.7 ? 'end' : 'start'}>{mark.label}</text></g> : null}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {ticks.map((t, i) => (i % every ? null : <text class="tick" x={Math.min(X(t), width - 3.4 * say(t).length - 1)} y={pad.t + H + 16} text-anchor="middle">{say(t)}</text>))}
      {xLabel ? <text class="lab" x={pad.l + W / 2} y={height - 4} text-anchor="middle">{xLabel}</text> : null}
      {key.map((o, i) => <g><line x1={pad.l} x2={pad.l + 26} y1={height + 12 + 18 * i} y2={height + 12 + 18 * i} stroke={seriesColour(i)} stroke-width="2.5" stroke-dasharray={DASH[i % 4]} /><text class="lab" x={pad.l + 34} y={height + 16 + 18 * i}>{o.label}</text></g>)}
    </svg>
  );
}

const SERIES = ['var(--primary)', 'var(--accent)', 'var(--info)', 'var(--ink-soft)', 'var(--danger)', 'var(--primary-deep)'];
export const seriesColour = (i) => SERIES[i % SERIES.length];

/** Kaplan-Meier step curves; each series { label, steps: [{ t, S, lo, hi }], censored: [t] }. */
export function KMPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><KMSvg {...props} width={w} height={heightFor(w, 260)} /></div>;
}

/* `names` writes each curve's name at its end, where no key stands beside the plot. */
function KMSvg({ series, label, unit = '', band, names, width, height }) {
  const pad = { l: 44, r: 14, t: 12, b: 40 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const tmax = Math.max(...series.map((s) => Math.max(s.tmax ?? 0, ...s.steps.map((x) => x.t))), 1e-9);
  const X = (t) => pad.l + (t / tmax) * W;
  const Y = (v) => pad.t + H - v * H;
  const stepPath = (steps, key, end) => {
    let d = `M${X(0)},${Y(1)}`;
    let prev = 1;
    for (const s of steps.slice(1)) { d += `L${X(s.t)},${Y(prev)}L${X(s.t)},${Y(s[key])}`; prev = s[key]; }
    return d + `L${X(end)},${Y(prev)}`;
  };
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{Math.round(t * 100)}%</text></g>)}
      {band && series.length === 1 ? <g>
        <path d={stepPath(series[0].steps, 'lo', series[0].tmax)} fill="none" stroke={seriesColour(0)} stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />
        <path d={stepPath(series[0].steps, 'hi', series[0].tmax)} fill="none" stroke={seriesColour(0)} stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />
      </g> : null}
      {series.map((s, i) => <g>
        <path d={stepPath(s.steps, 'S', s.tmax)} fill="none" stroke={seriesColour(i)} stroke-width="2" />
        {s.censored.map((t) => { const at = [...s.steps].reverse().find((x) => x.t <= t) || s.steps[0]; return <line x1={X(t)} x2={X(t)} y1={Y(at.S) - 4} y2={Y(at.S) + 4} stroke={seriesColour(i)} stroke-width="1.3" />; })}
      </g>)}
      {names ? series.map((s, i) => <text class="lab" x={X(s.tmax) - 5} y={Y(s.steps[s.steps.length - 1].S) - 7} text-anchor="end" style={`fill:${seriesColour(i)}`}>{s.label}</text>) : null}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {niceTicks(0, tmax, width < 420 ? 4 : 7).map((t) => <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{sig(t, 4)}</text>)}
      <text class="lab" x={pad.l + W / 2} y={height - 4} text-anchor="middle">Time{unit ? ` (${unit})` : ''}</text>
    </svg>
  );
}

/* ------------------------------------------------- diagnostic accuracy --- */

/**
 * ROC curves: each { label, path: [[fpr, tpr], ...] } from (0, 0) to (1, 1); marks [{ fpr, tpr, label, i }]
 * name chosen operating points on curve i. The chance diagonal is dashed. The plot area is square.
 */
export function RocPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><RocSvg {...props} width={w} /></div>;
}

function RocSvg({ curves, marks = [], label, width }) {
  const pad = { l: 46, r: 12, t: 12, b: 42 };
  const side = Math.max(160, Math.min(width - pad.l - pad.r, 340));
  const legend = curves.length > 1 ? 18 * curves.length + 6 : 0;
  const height = pad.t + side + pad.b + legend;
  const X = (v) => pad.l + v * side, Y = (v) => pad.t + side - v * side;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {ticks.map((t) => <g>
        <line class="grid" x1={X(0)} x2={X(1)} y1={Y(t)} y2={Y(t)} /><line class="grid" x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(1)} />
        <text class="tick" x={X(0) - 6} y={Y(t) + 4} text-anchor="end">{`${Math.round(t * 100)}%`}</text>
        <text class="tick" x={X(t)} y={Y(0) + 16} text-anchor="middle">{`${Math.round(t * 100)}%`}</text>
      </g>)}
      <line class="ref" x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(1)} />
      <line class="axis" x1={X(0)} x2={X(1)} y1={Y(0)} y2={Y(0)} /><line class="axis" x1={X(0)} x2={X(0)} y1={Y(0)} y2={Y(1)} />
      {curves.map((c, i) => <path d={c.path.map(([x, y], k) => `${k ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('')} fill="none" stroke={seriesColour(i)} stroke-width="2" class={`roc roc${i}`} />)}
      {marks.map((m) => <g>
        <circle cx={X(m.fpr)} cy={Y(m.tpr)} r="4.5" fill={seriesColour(m.i || 0)} stroke="var(--card)" stroke-width="1.5" />
        {m.label ? <text class="lab" x={X(m.fpr) + (m.fpr > 0.6 ? -8 : 8)} y={Y(m.tpr) + 16} text-anchor={m.fpr > 0.6 ? 'end' : 'start'}>{m.label}</text> : null}
      </g>)}
      <text class="lab" x={X(0.5)} y={pad.t + side + 34} text-anchor="middle">1 − specificity</text>
      <text class="lab" x={12} y={Y(0.5)} text-anchor="middle" transform={`rotate(-90 12 ${Y(0.5)})`}>Sensitivity</text>
      {curves.length > 1 ? curves.map((c, i) => <g>
        <line x1={X(0)} x2={X(0) + 22} y1={pad.t + side + pad.b + 10 + 18 * i} y2={pad.t + side + pad.b + 10 + 18 * i} stroke={seriesColour(i)} stroke-width="2.5" />
        <text class="lab" x={X(0) + 30} y={pad.t + side + pad.b + 14 + 18 * i}>{c.label}</text>
      </g>) : null}
    </svg>
  );
}

/**
 * Curves against a proportion on [0, 1] (predictive values against prevalence): series
 * [{ label, ys, lo?, hi? }] over xs, an optional marked x, percentages on both axes.
 */
export function ProportionCurves(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><PropCurvesSvg {...props} width={w} height={heightFor(w, 250) + 16 * props.series.length + 22} /></div>;
}

function PropCurvesSvg({ xs, series, mark, label, xLabel, width, height }) {
  const pad = { l: 46, r: 14, t: 22, b: 48 + 16 * series.length };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const X = (v) => pad.l + v * W, Y = (v) => pad.t + H - Math.max(0, Math.min(1, v)) * H;
  const line = (ys) => xs.map((x, k) => `${k ? 'L' : 'M'}${X(x).toFixed(1)},${Y(ys[k]).toFixed(1)}`).join('');
  const band = (lo, hi) => `${line(hi)}${[...xs].reverse().map((x, k) => `L${X(x).toFixed(1)},${Y(lo[xs.length - 1 - k]).toFixed(1)}`).join('')}Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {ticks.map((t) => <g>
        <line class="grid" x1={X(0)} x2={X(1)} y1={Y(t)} y2={Y(t)} />
        <text class="tick" x={X(0) - 6} y={Y(t) + 4} text-anchor="end">{`${Math.round(t * 100)}%`}</text>
        <text class="tick" x={X(t)} y={Y(0) + 16} text-anchor="middle">{`${Math.round(t * 100)}%`}</text>
      </g>)}
      {series.map((s, i) => (s.lo && s.hi ? <path d={band(s.lo, s.hi)} fill={seriesColour(i)} opacity="0.14" stroke="none" /> : null))}
      {series.map((s, i) => <path d={line(s.ys)} fill="none" stroke={seriesColour(i)} stroke-width="2" />)}
      {mark ? <g><line class="mark" x1={X(mark.x)} x2={X(mark.x)} y1={Y(1)} y2={Y(0)} />
        <text class="lab" x={X(mark.x)} y={pad.t - 6} text-anchor={mark.x > 0.85 ? 'end' : mark.x < 0.15 ? 'start' : 'middle'}>{mark.label}</text></g> : null}
      <line class="axis" x1={X(0)} x2={X(1)} y1={Y(0)} y2={Y(0)} />
      <text class="lab" x={X(0.5)} y={pad.t + H + 34} text-anchor="middle">{xLabel}</text>
      {series.map((s, i) => <g>
        <line x1={X(0)} x2={X(0) + 22} y1={pad.t + H + 50 + 16 * i} y2={pad.t + H + 50 + 16 * i} stroke={seriesColour(i)} stroke-width="2.5" />
        <text class="lab" x={X(0) + 28} y={pad.t + H + 54 + 16 * i}>{s.label}</text>
      </g>)}
    </svg>
  );
}

/* --------------------------------------------- agreement and synthesis --- */

/** Bland-Altman plot: difference against mean, with bias and limits of agreement. */
export function BlandAltmanPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><BASvg {...props} width={w} height={heightFor(w, 260)} /></div>;
}

function BASvg({ avg, diff, bias, loa, label, ref0 = 0, yLabel, width, height }) {
  const pad = { l: 46, r: 70, t: 12, b: 40 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  let x0 = Math.min(...avg), x1 = Math.max(...avg);
  let y0 = Math.min(...diff, loa[0], ref0), y1 = Math.max(...diff, loa[1], ref0);
  const px = (x1 - x0) * 0.05 || 1, py = (y1 - y0) * 0.08 || 1;
  x0 -= px; x1 += px; y0 -= py; y1 += py;
  const X = (v) => pad.l + ((v - x0) / (x1 - x0)) * W;
  const Y = (v) => pad.t + H - ((v - y0) / (y1 - y0)) * H;
  const dp = loa[1] - loa[0] >= 10 ? 1 : loa[1] - loa[0] >= 1 ? 2 : 3, show = (v) => (Number(v.toFixed(dp)) < 0 ? `−${Math.abs(v).toFixed(dp)}` : Math.abs(v).toFixed(dp));
  const hline = (v, cls, text) => <g><line class={cls} x1={pad.l} x2={pad.l + W} y1={Y(v)} y2={Y(v)} /><text class="lab" x={pad.l + W + 4} y={Y(v) + 4}>{text}</text></g>;
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {niceTicks(y0, y1, 5).map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{sig(t, 3)}</text></g>)}
      {avg.map((a, i) => <circle class="pt" cx={X(a)} cy={Y(diff[i])} r="2.6" />)}
      {hline(bias, 'curve', show(bias))}
      {hline(loa[0], 'ref', show(loa[0]))}
      {hline(loa[1], 'ref', show(loa[1]))}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {niceTicks(x0, x1, width < 420 ? 4 : 6).map((t) => <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{sig(t, 4)}</text>)}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={Y(ref0)} y2={Y(ref0)} opacity="0.5" />
      <text class="lab" x={pad.l + W / 2} y={height - 4} text-anchor="middle">Mean of the two methods</text>
      {yLabel ? <text class="lab" x={12} y={pad.t + H / 2} text-anchor="middle" transform={`rotate(-90 12 ${pad.t + H / 2})`}>{yLabel}</text> : null}
    </svg>
  );
}

function ratioTicks(lo, hi) {
  let t = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].filter((v) => v >= lo && v <= hi);
  if (t.length < 3) t = [0.01, 0.02, 0.03, 0.05, 0.07, 0.1, 0.15, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70, 100].filter((v) => v >= lo && v <= hi);
  return t.length >= 2 ? t : [lo, hi];
}

/** Tick positions and labels for an axis on the log (ratio), logit (proportion) or linear scale. */
function scaleTicks(scale, lo, hi, n) {
  if (scale === 'log') return ratioTicks(Math.exp(lo), Math.exp(hi)).map((v) => [Math.log(v), sig(v, 2)]);
  if (scale === 'logit') {
    const inv = (x) => 1 / (1 + Math.exp(-x));
    let t = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.98, 0.99].filter((p) => p >= inv(lo) && p <= inv(hi));
    while (t.length > n) t = t.filter((_, i) => i % 2 === 0);
    return t.map((p) => [Math.log(p / (1 - p)), `${Math.round(100 * p)}%`]);
  }
  return niceTicks(lo, hi, n).map((v) => [v, sig(v, 3)]);
}

/**
 * Forest plot. items: [{ kind: 'study' | 'pooled' | 'head', label, est, lo, hi, weight?, pi? }] on the display
 * scale (OR, proportion, mean difference); axis 'log' plots ratios on a log scale; nullAt is the no-effect value
 * (1 or 0), or null when there is none; sides are the captions either side of it; fmt prints a value.
 */
export function ForestPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><ForestSvg {...props} width={w} height={30 + props.items.length * 21 + 34} /></div>;
}

function ForestSvg({ items, axis = 'linear', nullAt = 0, sides, label, fmt = (v) => sig(v, 3), tickFmt = (v) => sig(v, 3), width, height, head = 'Study', col = 'Estimate (95% CI)' }) {
  const narrow = width < 600;
  const labelW = Math.round(Math.min(190, width * (narrow ? 0.36 : 0.26)));
  const textW = narrow ? 0 : 200;
  const pad = { l: labelW, r: textW + 10, t: 24, b: 34 };
  const W = Math.max(60, width - pad.l - pad.r);
  const tf = (v) => (axis === 'log' ? Math.log(v) : v);
  const vals = items.flatMap((r) => [r.lo, r.hi, ...(r.pi || [])]).filter((v) => Number.isFinite(v) && (axis !== 'log' || v > 0)).map(tf);
  if (nullAt !== null) vals.push(tf(nullAt));
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const padX = (hi - lo) * 0.06 || 0.5;
  lo -= padX; hi += padX;
  const X = (v) => pad.l + ((Math.max(lo, Math.min(hi, tf(v))) - lo) / (hi - lo)) * W;
  const studyW = items.filter((r) => r.kind === 'study').map((r) => r.weight || 0);
  const maxW = Math.max(...studyW, 1e-9), weighed = items.some((r) => r.weight !== undefined);
  const ticks = axis === 'log' ? ratioTicks(Math.exp(lo), Math.exp(hi)) : niceTicks(lo, hi, narrow ? 4 : 6);
  const yRow = (i) => pad.t + i * 21 + 10;
  const yAxis = pad.t + items.length * 21 + 4;
  const maxChars = Math.max(6, Math.floor((labelW - 8) / 7));
  const cut = (t) => (String(t).length > maxChars ? `${String(t).slice(0, maxChars - 1)}…` : String(t));
  const name = (r) => cut(narrow && r.short ? r.short : r.label);
  return (
    <svg class="plot forest" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      <text class="tick" x={4} y={14}>{head}</text>
      {!narrow ? <text class="tick" x={width - textW} y={14}>{col}</text> : null}
      {!narrow && weighed ? <text class="tick" x={width - 4} y={14} text-anchor="end">Weight</text> : null}
      {nullAt !== null ? <line class="grid" x1={X(nullAt)} x2={X(nullAt)} y1={pad.t - 6} y2={yAxis} /> : null}
      {items.map((r, i) => {
        const y = yRow(i);
        if (r.kind === 'head') return <text class="lab" x={4} y={y + 4} font-weight="600">{name(r)}</text>;
        const txt = Number.isFinite(r.est) ? `${fmt(r.est)} (${fmt(r.lo)} to ${fmt(r.hi)})` : '';
        if (r.kind === 'pooled') {
          return (
            <g>
              <text class="lab" x={4} y={y + 4} font-weight="600">{name(r)}</text>
              {r.pi ? <line class="ref" x1={X(r.pi[0])} x2={X(r.pi[1])} y1={y} y2={y} /> : null}
              <path class="diamond" d={`M${X(r.lo)},${y}L${X(r.est)},${y - 7}L${X(r.hi)},${y}L${X(r.est)},${y + 7}Z`} />
              {!narrow ? <text class="lab" x={width - textW} y={y + 4} font-weight="600">{txt}</text> : null}
              {!narrow && r.weight !== undefined ? <text class="lab" x={width - 4} y={y + 4} text-anchor="end" font-weight="600">{`${(100 * r.weight).toFixed(1)}%`}</text> : null}
            </g>
          );
        }
        const s = 4 + 9 * Math.sqrt((r.weight || 0) / maxW);
        return (
          <g>
            <text class="lab" x={4} y={y + 4}>{name(r)}</text>
            <line class="whisker" x1={X(r.lo)} x2={X(r.hi)} y1={y} y2={y} />
            <rect class="bar hot" x={X(r.est) - s / 2} y={y - s / 2} width={s} height={s} />
            {!narrow ? <text class="lab" x={width - textW} y={y + 4}>{txt}</text> : null}
            {!narrow && r.weight !== undefined ? <text class="lab" x={width - 4} y={y + 4} text-anchor="end">{`${(100 * r.weight).toFixed(1)}%`}</text> : null}
          </g>
        );
      })}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={yAxis} y2={yAxis} />
      {ticks.map((t) => <text class="tick" x={X(t)} y={yAxis + 14} text-anchor="middle">{tickFmt(t)}</text>)}
      {sides && nullAt !== null && X(nullAt) - 6 - sides[0].length * 6.6 >= 0 && X(nullAt) + 6 + sides[1].length * 6.6 <= width ? [
        // Drawn only when both fit (mono 11px is about 6.6px a character); the figure caption says it too.
        <text class="tick" x={X(nullAt) - 6} y={height - 3} text-anchor="end">{sides[0]}</text>,
        <text class="tick" x={X(nullAt) + 6} y={height - 3}>{sides[1]}</text>,
      ] : null}
    </svg>
  );
}

/**
 * Funnel plot on the analysis scale: effect against standard error (inverted), with pseudo 95% limits
 * around the pooled estimate. scale: 'log' (ratios), 'logit' (proportions) or 'linear' sets the axis labels.
 */
export function FunnelPlot(props) {
  const [ref, w] = useWidth();
  return <div class="plotbox" ref={ref}><FunnelSvg {...props} width={w} height={heightFor(w, 260) + (w < 480 ? 16 : 0)} /></div>;
}

function FunnelSvg({ y, se, centre, xLabel = 'Effect', scale = 'linear', label, width, height }) {
  const narrow = width < 480, up = 'standard error, inverted';
  const pad = { l: 46, r: 14, t: 12, b: narrow ? 56 : 40 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const smax = Math.max(...se) * 1.1;
  const xs = [...y, centre - 1.96 * smax, centre + 1.96 * smax];
  const lo = Math.min(...xs), hi = Math.max(...xs);
  const X = (v) => pad.l + ((v - lo) / (hi - lo)) * W;
  const Y = (s) => pad.t + (s / smax) * H;
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {niceTicks(0, smax, 4).map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{sig(t, 2)}</text></g>)}
      <path class="ref" fill="none" d={`M${X(centre - 1.96 * smax)},${Y(smax)}L${X(centre)},${Y(0)}L${X(centre + 1.96 * smax)},${Y(smax)}`} />
      <line class="mark" x1={X(centre)} x2={X(centre)} y1={Y(0)} y2={Y(smax)} />
      {y.map((v, i) => <circle class="pt" cx={X(v)} cy={Y(se[i])} r="3" />)}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {scaleTicks(scale, lo, hi, width < 420 ? 4 : 7).map(([t, txt]) => <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{txt}</text>)}
      {narrow ? [<text class="lab" x={width / 2} y={height - 20} text-anchor="middle">{xLabel}</text>, <text class="lab" x={width / 2} y={height - 4} text-anchor="middle">Vertical: {up}</text>]
        : <text class="lab" x={pad.l + W / 2} y={height - 4} text-anchor="middle">{xLabel}; {up}, on the vertical axis</text>}
    </svg>
  );
}

/* ------------------------------------------------------- epidemic curve --- */

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (x) => String(x).padStart(2, '0');
/** A day as '14 Mar', and a time as '18:00', from milliseconds read as UTC. */
export const dayLabel = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
export const timeLabel = (t) => { const d = new Date(t); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };

/**
 * Epidemic curve: touching bars for each interval of onset, stacked by group, with optional marks
 * (a common exposure such as a meal) and a shaded probable period of exposure. curve comes from
 * engine/outbreak.js epiCurve.
 */
export function EpiCurvePlot(props) {
  const [ref, w] = useWidth();
  const groups = props.curve.groups;
  return (
    <div class="plotbox" ref={ref}>
      <EpiSvg {...props} width={w} height={Math.round(Math.max(210, Math.min(300, w * 0.62)))} />
      {groups.length ? <ul class="plotlegend">{groups.map((g, i) => <li><span class="key" style={`background:${SERIES[i % SERIES.length]}`} />{g}</li>)}</ul> : null}
    </div>
  );
}

function EpiSvg({ curve, label, marks = [], band = null, width, height }) {
  const pad = { l: 40, r: 12, t: 24, b: 46 };
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const { bins, groups, unit } = curve;
  const t0 = bins[0].start, t1 = bins[bins.length - 1].end;
  const X = (t) => pad.l + ((t - t0) / (t1 - t0)) * W;
  const ymax = Math.max(1, ...bins.map((b) => b.count));
  const yt = niceTicks(0, ymax, 4).filter((t) => Number.isInteger(t) && t >= 0);
  const top = Math.max(ymax, yt[yt.length - 1] || 1) * 1.04;
  const Y = (c) => pad.t + H - (c / top) * H;
  // Label every k-th interval so that labels never collide.
  const per = unit === 'hour' ? 44 : 40;
  const k = Math.max(1, Math.ceil(bins.length / Math.max(1, Math.floor(W / per))));
  const ticks = bins.map((b, i) => ({ t: b.start, i })).filter((x) => x.i % k === 0);
  let lastDay = null;
  return (
    <svg class="plot epicurve" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <title>{label}</title>
      {band && Number.isFinite(band.from) && Number.isFinite(band.to) ? (
        <g><rect class="band" x={X(Math.max(t0, band.from))} y={pad.t} width={Math.max(2, X(Math.min(t1, band.to)) - X(Math.max(t0, band.from)))} height={H} />
          <text class="tick acc" x={X(Math.max(t0, band.from))} y={pad.t - 8}>{band.label}</text></g>
      ) : null}
      {yt.map((t) => <g><line class="grid" x1={pad.l} x2={pad.l + W} y1={Y(t)} y2={Y(t)} /><text class="tick" x={pad.l - 6} y={Y(t) + 4} text-anchor="end">{t}</text></g>)}
      {bins.map((b) => {
        if (!b.count) return null;
        const x = X(b.start), w = X(b.end) - X(b.start);
        if (!groups.length) return <rect class="bar epi" x={x} y={Y(b.count)} width={w} height={pad.t + H - Y(b.count)} />;
        let base = 0;
        return groups.map((g, i) => {
          const v = b.groups[g] || 0;
          if (!v) return null;
          const y = Y(base + v), h = Y(base) - Y(base + v);
          base += v;
          return <rect class="bar epi" style={`fill:${SERIES[i % SERIES.length]}`} x={x} y={y} width={w} height={h} />;
        });
      })}
      {(() => { const other = bins.map((b) => b.count - groups.reduce((s, g) => s + (b.groups[g] || 0), 0)); return groups.length ? bins.map((b, i) => (other[i] > 0 ? <rect class="bar epi other" x={X(b.start)} y={Y(b.count)} width={X(b.end) - X(b.start)} height={Y(b.count - other[i]) - Y(b.count)} /> : null)) : null; })()}
      <line class="axis" x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} />
      {ticks.map(({ t }) => {
        const day = dayLabel(t);
        const showDay = unit !== 'hour' || day !== lastDay;
        lastDay = day;
        return (
          <g>
            <line class="axis" x1={X(t)} x2={X(t)} y1={pad.t + H} y2={pad.t + H + 4} />
            <text class="tick" x={X(t)} y={pad.t + H + 16} text-anchor="middle">{unit === 'hour' ? timeLabel(t) : day}</text>
            {unit === 'hour' && showDay ? <text class="tick" x={X(t)} y={pad.t + H + 30} text-anchor="middle">{day}</text> : null}
          </g>
        );
      })}
      {marks.filter((m) => Number.isFinite(m.t) && m.t >= t0 && m.t <= t1).map((m) => (
        <g><line class="mark" x1={X(m.t)} x2={X(m.t)} y1={pad.t} y2={pad.t + H} /><text class="tick acc" x={X(m.t) + 3} y={pad.t + 10}>{m.label}</text></g>
      ))}
      <text class="tick" transform={`translate(11 ${pad.t + H / 2}) rotate(-90)`} text-anchor="middle">Cases</text>
    </svg>
  );
}
