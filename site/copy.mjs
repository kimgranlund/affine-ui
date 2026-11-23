// The site's words that no manifest holds, each an input named once with its reason (D27). Read by site/pages.mjs and by scripts/site-check.mjs, which derives each page from them a second time.
// Everything a manifest or a registry can say is read from it; only what is below is written here.

/** Home's lede: the user's own sentence from their specimen of the ruled sheet (2026-11-23). */
export const LEDE = 'Affine is a set of web components and tokens in which every length follows from one text size. Change the text size and every control, gap and corner changes with it, in whole pixels.';

/** One sentence per layer, shown on Home under the layer's name beside its live count. Written for this site: each is true of this tree. */
export const LAYERS = {
  tokens: 'The system: the constants and the lines in F that every length is built from, one group each.',
  components: 'Light-DOM elements that read the tokens, one stylesheet and one manifest each.',
  recipes: 'Markup and a stylesheet on a native element: a dialog, a table, a sheet.',
  blocks: 'Elements and frames that compose the components: an index, a navigation menu, the App Shell.',
};

/** The letter of each layer in a sheet number (`C-07`), then two digits in registry order; 00 is the layer's own index. H is Home, A the app shells (blocks are B), N the stories. No two layers share one. */
export const LETTERS = { home: 'H', tokens: 'T', components: 'C', recipes: 'R', blocks: 'B', shells: 'A', stories: 'N' };

/** A manifest's kinds (kit/manifest.ts) in a reader's words, for the kicker of a component's sheet. */
export const KIND_WORDS = { 'form-control': 'Form control', action: 'Action', icon: 'Icon', option: 'Option', field: 'Field', group: 'Group', surface: 'Surface', part: 'Part', control: 'Control', page: 'Page' };

/** The tabs of the bar, in order: the label, the route and the route's first segments that mark it current (`/shells/…` is under Blocks). */
export const TABS = [
  { label: 'Home', path: '/', under: [] },
  { label: 'Components', path: '/components', under: ['components'] },
  { label: 'Recipes', path: '/recipes', under: ['recipes'] },
  { label: 'Blocks', path: '/blocks', under: ['blocks', 'shells'] },
  { label: 'Tokens', path: '/tokens', under: ['tokens'] },
  { label: 'Stories', path: '/stories', under: ['stories'] },
];

/** The blocks whose sheet shows the example as code, not live, each with its reason: a live copy would take over the page that holds it (D27: a named input). */
export const NOT_LIVE = {
  jig: 'block-jig looks its parts up by id in the whole document, and the page holds the one jig the site opens in Tune.',
  trigger: 'block-trigger is a floating square the page already has: a second would sit over the first and share its stored place.',
};

/** The specimens that do not fit their three or four columns at 1280px and take the whole line (`data-wide`): a route and the captions of its specimens. Measured with the site's own check, which fails on any other specimen that scrolls its box. */
export const WIDE = {
  '/components/calendar': ['22px'],
  '/components/otp': ['22px'],
  '/components/tabs': ['22px'],
  '/recipes/table': ['22px'],
  '/recipes/index': ['22px', 'A column of prose, 14px', 'On the grid, 14px'],
  '/recipes/preview': ['14px', '22px'],
};
