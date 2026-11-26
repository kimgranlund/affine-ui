// The site's words that no manifest holds, each an input named once with its reason (D27). Read by site/pages.mjs and by scripts/site-check.mjs, which derives each page from them a second time.
// Everything a manifest or a registry can say is read from it; only what is below is written here.

/** Home's lede: the user's own sentence from their specimen of the ruled sheet (2026-11-23). */
export const LEDE = 'Affine is a set of web components and tokens in which every length follows from one text size. Change the text size and every control, gap and corner changes with it, in whole pixels.';

/** One sentence per layer, shown on Home under the layer's name beside its live count, and as the summary of the layer's own page (L-010). Written for this site: each is true of this tree. */
export const LAYERS = {
  tokens: 'The system: the constants and the lines in F that every length is built from, one group each.',
  components: 'Light-DOM elements that read the tokens, one stylesheet and one manifest each.',
  patterns: 'Markup and a stylesheet on a native element: a dialog, a table, a sheet.',
  blocks: 'Elements and frames that compose the components: an index, a navigation menu, the App Shell.',
  stories: 'Short arguments with live specimens.',
  prototypes: 'Trials of an idea on the kit, before it is decided: none is part of the system, and nothing here depends on one.',
};

/** What the Prototypes page says of its links (D60): a prototype's page is its own file, served by `npm run serve` at its folder, and the published single file cannot carry it. Written for this site. */
export const PROTOTYPES_NOTE = 'Each name opens the prototype\'s own page, which `npm run serve` serves beside this site. On the published single-file site the page is not there: the list is what was tried and where it stands, and the findings are in the repo.';

/** The tabs of the bar, in order: the label, the route and the route's first segments that mark it current (`/shells/…` is under Blocks). Home has no tab: the wordmark is its link (L-010). */
export const TABS = [
  { label: 'Components', path: '/components', under: ['components'] },
  { label: 'Patterns', path: '/patterns', under: ['patterns'] },
  { label: 'Blocks', path: '/blocks', under: ['blocks', 'shells'] },
  { label: 'Tokens', path: '/tokens', under: ['tokens'] },
  { label: 'Stories', path: '/stories', under: ['stories'] },
  { label: 'Prototypes', path: '/prototypes', under: ['prototypes'] },
];

/** The page widths Settings offers besides Full (L-029), in px, widest first: a phone, a tablet and a laptop, each one of the widths check's grid walk visits (GRID_WIDTHS in scripts/site-check.mjs), so every width a visitor can pick is one the check holds the page to.
 *  A width is the one length on a page that is not a line in F (D36), so these are inputs, not tokens. site/index.html writes one option for each, and check holds the two equal. */
export const WIDTHS = [1280, 768, 380];

/** The blocks whose sheet shows them live in a frame, a document of their own, rather than in the page (D69, L-056: "Render them live in a frame"), each with its reason (D27: a named input). The frame's document is held once in the file (siteFrames in scripts/lib.mjs) and given by site/site.js. */
export const FRAMED = {
  jig: 'block-jig looks its parts up by id in the whole document, and its example elides its panel, so the frame holds the built jig itself, the document Tune opens.',
  trigger: 'block-trigger floats over the viewport and keeps its place in storage, so in the page it would float over the sheet that documents it; the frame is its viewport, its example the document\'s body.',
};
