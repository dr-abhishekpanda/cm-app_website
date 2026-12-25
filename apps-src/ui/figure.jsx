/* Figures drawn as SVG strings by the engine (flow diagrams, wheels), shown on white paper in either
 * theme, and saved as PNG for Word or SVG for a journal. */
import { useState, useRef, useEffect } from 'preact/hooks';
import { downloadText } from './core.jsx';

/** Save an SVG string as a PNG through a canvas; scale 3 gives about 300 dpi across an A4 page. Resolves false when the browser does not allow it. */
export function savePng(name, svg, scale = 3) {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => done(!!b && downloadText(name, b, 'image/png')), 'image/png');
      } catch { done(false); }
    };
    img.onerror = () => done(false);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/** An SVG figure with its downloads. `label` describes it to screen readers; `file` is the name without an extension;
 * `narrow` is the same figure drawn for a phone, shown there in its place; `left` starts a wide figure at its left
 * edge, where the names of its rows are. The downloads are always of `svg`. */
export function SvgFigure({ svg, narrow, label, file, fit = false, left = false }) {
  const [msg, setMsg] = useState(''), [wide, setWide] = useState(false);
  const box = useRef(null), centred = useRef(false);
  // On a phone a wide figure scrolls inside its frame: start in the middle (or at the left), and say so.
  useEffect(() => {
    const el = box.current;
    if (!el || fit) return;
    const over = el.scrollWidth > el.clientWidth + 1;
    setWide(over);
    if (over && !left && !centred.current) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; centred.current = true; }
  }, [svg, fit]);
  if (!svg) return null;
  const say = (ok, name) => setMsg(ok ? `Saved ${name}.` : 'This browser did not allow the download.');
  return (
    <figure class="svgfig">
      <div ref={box} class={`paper${fit ? ' fit' : ''}${narrow ? ' two' : ''}`} role="img" aria-label={label} tabindex={fit ? undefined : '0'} dangerouslySetInnerHTML={{ __html: narrow ? `<div class="w">${svg}</div><div class="n">${narrow}</div>` : svg }} />
      {wide ? <p class="small flush">Swipe sideways to see the whole figure; the downloads have all of it.</p> : null}
      <div class="btn-row">
        <button type="button" class="btn primary small" onClick={async () => say(await savePng(`${file}.png`, svg), `${file}.png`)}>Download for Word (.png)</button>
        <button type="button" class="btn ghost small" onClick={() => say(downloadText(`${file}.svg`, svg, 'image/svg+xml'), `${file}.svg`)}>Download as .svg</button>
      </div>
      {msg ? <p class="small" role="status">{msg}</p> : null}
    </figure>
  );
}
