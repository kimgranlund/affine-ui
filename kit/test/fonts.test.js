import { html } from '../core/html.js';
import { stage, pageSheets, eq, test, data } from './harness.js';

await test('tokens/fonts.css: the roles take Inter Tight and IBM Plex Mono, the pinned URL is asked once, and a page without it keeps its own --font-mono', async () => {
  if (!window.fontsAsked) throw new Error('needs the check to answer Google Fonts: run it through npm run check');
  const url = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@600;800&family=IBM+Plex+Mono:wght@400;500&display=swap';
  const link = (f) => `<link rel="stylesheet" href="${new URL('../../' + f, import.meta.url).href}">`;
  const parts = '<span id="d" class="ty t-display">D</span><h1 id="h" class="ty t-heading">H</h1><h2 id="s" class="ty t-subheading">S</h2><span id="k" class="ty t-kicker">K</span><ui-tier tier="brand"><span id="bd" class="ty t-display">B</span></ui-tier><ui-number><span data-part="text">1</span></ui-number><ui-textarea id="m" mono aria-label="m"></ui-textarea>';
  const show = async (head, tail) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    frame.srcdoc = `<!doctype html>${head}${pageSheets()}${tail}<body>${parts}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try {
      const w = frame.contentWindow, d = frame.contentDocument;
      const family = (el) => w.getComputedStyle(el).fontFamily.replaceAll('"', ''); // engines differ on quoting a name with a space
      const weight = (id) => w.getComputedStyle(d.getElementById(id)).fontWeight;
      return Object.assign(['d', 'h', 's', 'k'].map((id) => family(d.getElementById(id))).concat(family(d.querySelector('ui-number > [data-part="text"]')), family(d.getElementById('m'))), { weights: ['d', 'bd', 'h'].map(weight) });
    } finally { frame.remove(); }
  };
  const loaded = await show('', link('tokens/fonts.css'));
  eq(loaded.map((f, i) => f.startsWith(i < 3 ? 'Inter Tight' : 'IBM Plex Mono')), [true, true, true, true, true, true], 'display, heading, subheading, kicker, number text, mono textarea');
  eq(loaded.weights, ['800', '800', '600'], 'with fonts.css: Display 800 at the root and in a Brand tier, heading stays 600');
  eq((await window.fontsAsked()).filter((u) => u === url).length, 1, 'the pinned URL asked once');
  // No fonts.css: a page's own --font-mono, set on html before the token files, is not outranked by a token file.
  const own = await show('<style>html { --font-mono: Courier, monospace; }</style>', '');
  eq(own.weights, ['600', '600', '600'], 'without fonts.css: Display stays 600');
  eq(own.slice(4), ['Courier, monospace', 'Courier, monospace'], 'the number text and a mono textarea read the page\'s own --font-mono');
});
