// @ts-check
/**
 * lens.js: startLens, the lens of Liquid Glass (tokens/materials, L-097): it bends what is behind a glass surface near its rounded edge, as a convex pane does. It imports nothing.
 *
 *   const { stop, settled } = startLens({ attribute: 'data-<the material attribute>', value: 'liquid-glass' });   // every such surface in the document, now and as the page changes
 *   stop();                     // every surface back to its stylesheet's filter, every filter it made removed
 *
 * startLens({ attribute, value }, { root = document } = {}) → { stop, settled }  (D180)
 *   `settled` resolves after the first scan (at once where the lens is unsupported); `stop()` is safe twice and settles a scan not yet made. `root` is the document or the element whose surfaces are lensed.
 *   The page names the material (the kit names none: a component reads its relief's roles, and the page picks the material, tokens/CONTEXT.md):
 *   `attribute` is the attribute a region names its material by, `value` Liquid Glass's name in it.
 *   - Where: an element whose nearest region with `attribute` (itself included) has `value`, and whose own computed `backdrop-filter` is not
 *     `none`: the lifted and floating surfaces the material gives a backdrop filter (tokens/materials/materials.css), and nothing else, so a
 *     quiet button and a text box, which the material leaves solid, are never lensed. No tag list: a new surface that reads the relief roles is found.
 *   - What: the element's inline `backdrop-filter` becomes `url("#<id>")` followed by its stylesheet's own filter (the blur, saturation and
 *     brightness), so the lens bends the backdrop and the material's blur still applies after it. The filter <id> is an SVG filter in one hidden
 *     `<svg data-kit-lens>` at the end of body: an feImage holding a displacement map drawn for the surface's border box and corner radii, and
 *     feDisplacementMap passes that move each pixel of the backdrop toward the inside, most at the edge, none past a band as wide as the largest
 *     corner radius (a convex squircle's surface refracted at n = 1.5, weighted by its thickness), one pass per colour channel when the dispersion is not 0.
 *     Surfaces of the same size, radii and inputs share one filter; a filter no surface uses is removed.
 *   - Inputs, read from the surface's computed style (tokens/materials): `--materials-clear-refraction` (the rim moves the backdrop by that
 *     share of the band) and `--materials-clear-dispersion` (red moves that share further and blue that share less). A refraction of 0 lenses nothing.
 *   - Only in an engine that draws an SVG filter in `backdrop-filter` (Chromium; `lensSupported()`). Elsewhere it changes nothing and every
 *     engine draws the material's portable glass. It also changes nothing, and takes back what it wrote, while `prefers-reduced-transparency:
 *     reduce` or `forced-colors: active` matches, and follows either when it changes.
 *   - When: at the call (a frame later), when an element is added or removed or the material attribute, `class`, `level`, `variant`, `size`,
 *     `hidden`, `open` or `popover` attribute changes anywhere (one pass a frame), and for a surface whose border box changes size (a
 *     ResizeObserver: a popup that opens, a window, a text size). Nothing runs on scroll. A page's own inline `backdrop-filter` is never replaced.
 *   - The map is a raster as many pixels wide and tall as the box, rounded up; the feImage is drawn at the box's exact size over it.
 */

const LENS = 'data-kit-lens';
const SVG = 'http://www.w3.org/2000/svg';
const N = 1.5; // the index of refraction of glass: the profile below is refracted by Snell's law at this index (an input: crown glass)

/** Whether this engine draws an SVG filter given to `backdrop-filter`: Chromium only (WebKit and Gecko parse it and draw nothing). */
export function lensSupported() {
  const data = /** @type {any} */ (navigator).userAgentData;
  if (data?.brands) return data.brands.some((/** @type {{ brand: string }} */ b) => /Chromium/.test(b.brand));
  return /Chrome\//.test(navigator.userAgent) && !/Firefox\//.test(navigator.userAgent);
}

/** The refraction profile across the band, sampled at 256 steps from the edge (x = 0) to its inner end (x = 1), normalised to its largest: the sideways shift of a vertical ray through a pane whose surface is a convex squircle,
 *  its local thickness h(x) times the tangent of the angle Snell's law bends it by at the surface's slope. It rises from the very rim to its largest a twentieth of the band in and fades to none by the band's end. */
const PROFILE = (() => {
  const steps = 256, out = new Float64Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.min(1 - 1e-6, Math.max(1e-6, i / steps)); // x: 0 at the edge, 1 where the band meets the flat middle
    const h = Math.pow(1 - Math.pow(1 - x, 4), 0.25), slope = Math.pow(1 - x, 3) * Math.pow(h, -3); // h(x) = (1 - (1 - x)^4)^(1/4) and its derivative
    const t1 = Math.atan(slope), t2 = Math.asin(Math.sin(t1) / N);
    out[i] = h * Math.tan(t1 - t2);
  }
  const max = Math.max(...out);
  return out.map((v) => v / max);
})();
const profile = (/** @type {number} */ x) => { const i = Math.min(256, Math.max(0, x * 256)); const a = Math.floor(i), b = Math.min(256, a + 1); return PROFILE[a] + (PROFILE[b] - PROFILE[a]) * (i - a); };

/** A length of a computed radius ("8px", "50%", "8px 4px") against a side, the smaller of its two. @param {string} v @param {number} w @param {number} h */
const radius = (v, w, h) => {
  const [a, b = a] = v.trim().split(/\s+/);
  const len = (/** @type {string} */ s, /** @type {number} */ side) => (s.endsWith('%') ? (parseFloat(s) / 100) * side : parseFloat(s) || 0);
  return Math.min(len(a, w), len(b, h));
};

/**
 * The displacement map of a box, as a PNG data URL: red and green carry the x and y shift (0.5 none), toward the inside, largest at the edge.
 * @param {number} w @param {number} h @param {[number, number, number, number]} radii top-left, top-right, bottom-right, bottom-left @param {number} band
 */
function drawMap(w, h, radii, band) {
  const W = Math.max(1, Math.ceil(w)), H = Math.max(1, Math.ceil(h));
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const img = ctx.createImageData(W, H), px = img.data;
  const cx = w / 2, cy = h / 2;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = ((i + 0.5) / W) * w, y = ((j + 0.5) / H) * h;
      const left = x < cx, top = y < cy;
      const r = top ? (left ? radii[0] : radii[1]) : (left ? radii[3] : radii[2]);
      const sx = left ? -1 : 1, sy = top ? -1 : 1; // the outward direction of this quadrant
      const qx = Math.abs(x - cx) - (cx - r), qy = Math.abs(y - cy) - (cy - r);
      let inside, nx, ny; // the distance in from the edge, and the inward unit normal
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; inside = r - l; nx = -sx * (qx / l); ny = -sy * (qy / l); }
      else if (qx > qy) { inside = r - qx; nx = -sx; ny = 0; }
      else { inside = r - qy; nx = 0; ny = -sy; }
      const m = inside < 0 || band <= 0 || inside >= band ? 0 : profile(inside / band);
      const k = (j * W + i) * 4;
      px[k] = Math.round(127.5 + 127.5 * nx * m); // a channel's byte is an integer: the map's own quantisation, half a step of 255 at most
      px[k + 1] = Math.round(127.5 + 127.5 * ny * m);
      px[k + 2] = 128;
      px[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/** @param {string} attribute @param {string} value @param {ParentNode & Node} root @returns {{ stop: () => void, settled: Promise<void> }} */
function startIn(attribute, value, root) {
  const doc = root.ownerDocument ?? /** @type {Document} */ (root);
  /** @type {() => void} */ let first = () => {};
  const settled = new Promise((resolve) => { first = () => resolve(undefined); });
  const glass = `[${attribute}="${CSS.escape(value)}"]`, named = `[${attribute}]`;
  /** @type {Map<string, { el: SVGFilterElement, users: number }>} */
  const filters = new Map();
  /** @type {Map<HTMLElement, { key: string, value: string, base: string }>} */
  const lensed = new Map();
  let count = 0, frame = 0, stopped = false;
  /** @type {SVGSVGElement | null} */
  let host = null;
  const media = ['(prefers-reduced-transparency: reduce)', '(forced-colors: active)'].map((q) => doc.defaultView?.matchMedia(q));
  const allowed = () => !media.some((m) => m?.matches);

  const svgHost = () => {
    if (host?.isConnected) return host;
    host = /** @type {SVGSVGElement} */ (doc.createElementNS(SVG, 'svg'));
    host.setAttribute(LENS, '');
    host.setAttribute('aria-hidden', 'true');
    host.setAttribute('focusable', 'false');
    host.setAttribute('width', '0');
    host.setAttribute('height', '0');
    host.style.position = 'absolute';
    host.style.overflow = 'hidden';
    host.style.pointerEvents = 'none';
    host.append(doc.createElementNS(SVG, 'defs'));
    doc.body.append(host);
    return host;
  };

  /** @param {string} key @param {number} w @param {number} h @param {[number, number, number, number]} radii @param {number} band @param {number} shift @param {number} spread */
  const filterFor = (key, w, h, radii, band, shift, spread) => {
    const had = filters.get(key);
    if (had) { had.users++; return had.el.id; }
    const f = /** @type {SVGFilterElement} */ (doc.createElementNS(SVG, 'filter'));
    f.id = `kit-lens-${++count}`;
    const set = (/** @type {Element} */ e, /** @type {Record<string, string | number>} */ a) => { for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };
    set(f, { x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', 'data-size': `${w} ${h}`, 'data-radii': radii.join(' ') });
    const map = set(doc.createElementNS(SVG, 'feImage'), { href: drawMap(w, h, radii, band), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' });
    f.append(map);
    const pass = (/** @type {number} */ scale, /** @type {string} */ result) => f.appendChild(set(doc.createElementNS(SVG, 'feDisplacementMap'), { in: 'SourceGraphic', in2: 'map', scale: 2 * scale, xChannelSelector: 'R', yChannelSelector: 'G', result }));
    if (!spread) pass(shift, 'out');
    else {
      // keeps one channel of a pass, made opaque: row c of the matrix is the identity's, the other colour rows are zero and the alpha row is 1, so the three add up to the
      // displaced colour whatever the backdrop's alpha; the green pass's alpha is put back last ("in"). Kept translucent, the three alphas would screen to more than the
      // backdrop's own and grey a pane whose backdrop is clear (a glass card in a glass card).
      const channel = (/** @type {number} */ c, /** @type {string} */ from, /** @type {string} */ result) => f.appendChild(set(doc.createElementNS(SVG, 'feColorMatrix'), { in: from, type: 'matrix', values: [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((i) => (r === c && i === r ? 1 : 0)).join(' ')).join(' ') + ' 0 0 0 0 1', result }));
      pass(shift * (1 + spread), 'dr'); channel(0, 'dr', 'r');
      pass(shift, 'dg'); channel(1, 'dg', 'g');
      pass(shift * (1 - spread), 'db'); channel(2, 'db', 'b');
      f.append(set(doc.createElementNS(SVG, 'feBlend'), { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }));
      f.append(set(doc.createElementNS(SVG, 'feBlend'), { in: 'rg', in2: 'b', mode: 'screen', result: 'rgb' }));
      f.append(set(doc.createElementNS(SVG, 'feComposite'), { in: 'rgb', in2: 'dg', operator: 'in', result: 'out' }));
    }
    /** @type {Element} */ (svgHost().firstElementChild).append(f);
    filters.set(key, { el: f, users: 1 });
    return f.id;
  };
  const release = (/** @type {string} */ key) => { const f = filters.get(key); if (f && --f.users <= 0) { f.el.remove(); filters.delete(key); } };

  /** Takes back what was written on one surface. @param {HTMLElement} el */
  const clear = (el) => {
    const was = lensed.get(el);
    if (!was) return;
    if (el.style.backdropFilter === was.value) el.style.removeProperty('backdrop-filter');
    release(was.key);
    lensed.delete(el);
    resize.unobserve(el);
  };

  /** Gives one surface its lens, or takes it back, for its box now. @param {HTMLElement} el @param {string} base its stylesheet's filter @param {number} [w] @param {number} [h] */
  const apply = (el, base, w, h) => {
    const cs = getComputedStyle(el);
    if (w === undefined || h === undefined) { const b = el.getBoundingClientRect(); w = b.width; h = b.height; }
    const shift0 = parseFloat(cs.getPropertyValue('--materials-clear-refraction')), spread = parseFloat(cs.getPropertyValue('--materials-clear-dispersion')) || 0;
    const radii = /** @type {[number, number, number, number]} */ ([cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((v) => Math.min(radius(v, w, h), w / 2, h / 2)));
    const band = Math.max(...radii), shift = (shift0 || 0) * band;
    const was = lensed.get(el);
    if (!w || !h || !shift) { if (was) { if (el.style.backdropFilter === was.value) el.style.removeProperty('backdrop-filter'); release(was.key); lensed.set(el, { key: '', value: '', base }); } return; }
    const key = `${w} ${h} ${radii.join(' ')} ${shift} ${spread}`;
    if (was?.key === key && el.style.backdropFilter === was.value && was.base === base) return;
    const id = filterFor(key, w, h, radii, band, shift, spread);
    if (was?.key) release(was.key);
    const value = `url("#${id}") ${base}`;
    if (el.style.backdropFilter !== value) el.style.backdropFilter = value;
    lensed.set(el, { key, value: el.style.backdropFilter, base });
  };

  const resize = new ResizeObserver((entries) => {
    for (const e of entries) {
      const el = /** @type {HTMLElement} */ (e.target), was = lensed.get(el);
      if (!was) continue;
      const box = e.borderBoxSize?.[0];
      apply(el, was.base, box ? box.inlineSize : undefined, box ? box.blockSize : undefined);
    }
  });

  /** The surface's own filter, its stylesheet's, read with what this wrote taken off. @param {HTMLElement} el */
  const baseOf = (el) => {
    const was = lensed.get(el), mine = was && el.style.backdropFilter === was.value && was.value !== '';
    if (mine) el.style.removeProperty('backdrop-filter');
    const base = getComputedStyle(el).backdropFilter;
    if (mine) el.style.backdropFilter = /** @type {{ value: string }} */ (was).value;
    return base;
  };

  const scan = () => {
    frame = 0;
    if (stopped) return;
    first();
    /** @type {Set<HTMLElement>} */
    const found = new Set();
    if (allowed()) {
      const regions = [...(root.nodeType === 1 && /** @type {Element} */ (root).matches(glass) ? [/** @type {Element} */ (root)] : []), ...root.querySelectorAll(glass)];
      for (const region of regions) {
        for (const el of /** @type {HTMLElement[]} */ ([region, ...region.querySelectorAll('*')])) {
          if (!(el instanceof HTMLElement) || el.closest(named) !== region || found.has(el)) continue;
          const was = lensed.get(el);
          if (!was && el.style.backdropFilter) continue; // the page's own
          const base = baseOf(el);
          if (base === 'none' || !base) continue;
          found.add(el);
          if (!was) resize.observe(el);
          if (!was || was.base !== base) apply(el, base);
        }
      }
    }
    for (const el of [...lensed.keys()]) if (!found.has(el)) clear(el);
  };
  const later = () => { if (!frame && !stopped) frame = requestAnimationFrame(scan); };

  const watch = new MutationObserver(later);
  watch.observe(root.nodeType === 9 ? doc.documentElement : root, { subtree: true, childList: true, attributes: true, attributeFilter: [attribute, 'class', 'level', 'variant', 'size', 'hidden', 'open', 'popover'] });
  for (const m of media) m?.addEventListener('change', later);
  later();

  const stop = () => {
    stopped = true;
    first();
    if (frame) cancelAnimationFrame(frame);
    watch.disconnect();
    resize.disconnect();
    for (const m of media) m?.removeEventListener('change', later);
    for (const el of [...lensed.keys()]) clear(el);
    host?.remove();
  };
  return { stop, settled };
}

/** @param {{ attribute: string, value: string }} material @param {{ root?: ParentNode & Node }} [scope] @returns {{ stop: () => void, settled: Promise<void> }} */
export function startLens({ attribute, value }, { root = document } = {}) {
  if (!lensSupported() || typeof ResizeObserver === 'undefined') return { stop() {}, settled: Promise.resolve() };
  return startIn(attribute, value, root);
}
