// The site's words that no manifest holds, each an input named once with its reason (D27). Read by site/pages.mjs and by scripts/site-check.mjs, which derives each page from them a second time.
// Everything a manifest or a registry can say is read from it; only what is below is written here.

/** Home's lede: the user's own sentence from their specimen of the ruled sheet (2026-11-23). */
export const LEDE = 'Affine is a set of web components and tokens in which every length follows from one text size. Change the text size and every control, gap and corner changes with it, in whole pixels.';
/** The line under the lede: where the packages and their source are. Each link's key is the only word counted of a press (site/consent.js). */
export const PACKAGES = { npm: 'https://www.npmjs.com/package/@affine-ui/kit', github: 'https://github.com/kimgranlund/affine-ui' };

/** One sentence per layer, shown on Home under the layer's name beside its live count, and as the summary of the layer's own page (L-010). Written for this site: each is true of this tree. */
export const LAYERS = {
  tokens: 'The system: the constants and the lines in F that every length is built from, one group each.',
  components: 'Light-DOM elements that read the tokens, one stylesheet and one manifest each.',
  patterns: 'Markup and a stylesheet on a native element: a dialog, a table, a sheet.',
  blocks: 'Elements and frames that compose the components: an index, a navigation menu, the App Shell.',
  stories: 'Short arguments with live specimens.',
  materials: 'What a surface is made of, set by the nearest data-material: its relief takes a ground, an edge, a cast and a backdrop from it, and no box moves.',
  themes: 'Named sets of the system\'s inputs, each built into a stylesheet of its own: colour families, a material, and any constant a theme changes.',
  compose: 'A design as a document, changed one line at a time: every command of `@affine-ui/compose`, from its registry, with the function the typed API gives it.',
  functions: 'The commands and functions the packages give, the shapes data travels in, and what could come next.',
  prototypes: 'Trials of an idea on the kit, before it is decided: none is part of the system, and nothing here depends on one.',
};

/** What the Compose page says before its tables: the three ways a line is run. Written for this site; the tables are the registry's (compose/registry.json). */
export const COMPOSE_WAYS = [
  'Every change to a design is one line: the command\'s words, then its arguments, as each row\'s Line spells them (`@id` an id, `"…"` text, `[…]` optional). A person, an agent, a script and CI write the same lines, and the kit\'s validator judges each one before it applies.',
  'In a terminal, `npx affine-ui-compose design.json \'<line>\'` runs one line, `--plan` shows what it would change, and `describe` lists every command. `mcp` serves the same lines to an agent as four tools: describe, read, plan and edit.',
  'In JavaScript, `createCompose({ world, caller })` from `@affine-ui/compose/api.js` gives one function per command, named in each row\'s Function, taking the line\'s arguments as one object; a read is under `read`. `c.transaction((t) => { … }, { why })` runs several as one line and one undo.',
];

/** The Compose page's example: a sign-up screen in ten lines, each a command of the registry, chosen so the document holds every part of its shape (two screens, a form, a field, a state with a patch, data, a binding, a flow and a changed constant). The build runs them through a session (scripts/build/site-data.mjs); a refused line fails the build. Written for this site. */
export const COMPOSE_EXAMPLE = [
  'screen add @signup "Sign up"',
  'screen add @done "Done"',
  'form add @form "Create your account" in @signup submit="Sign up"',
  'field add email @email "Work email" in @form +required',
  'state add @signup error',
  'state set @signup error @email-field error="That address is taken" -- the address is taken',
  'data set user {"email":"ada@example.com"}',
  'bind @email value=user.email',
  'flow add @to-done from @form-submit to @done',
  'token set control-slot-offset -6px',
];

/** What the Compose page says before its example's lines. Written for this site. */
export const COMPOSE_EXAMPLE_LEDE = 'Ten lines make a sign-up screen and a done screen, with an error state, sample data bound to the field, a flow from the button and one constant changed. A refused line changes nothing and says why: here `+invalid` on the input would be refused, since `ui-input` has no such setting, so the state sets the field\'s `error` instead.';

/** What the Prototypes page says of its links (D60): a prototype's page is its own file beside the site, on GitHub Pages (D241) and under `npm run serve`; a copy of the site as one file cannot carry it. Written for this site. */
export const PROTOTYPES_NOTE = 'Each name opens the prototype\'s own page, which is beside this site on GitHub Pages and under `npm run serve`. In a copy of the site as one file the page is not there: the list is what was tried and where it stands.';

/** The tabs of the bar, in order: the label, the route and the route's first segments that mark it current (`/shells/…` is under Blocks). Home has no tab: the wordmark is its link (L-010). */
export const TABS = [
  { label: 'Components', path: '/components', under: ['components'] },
  { label: 'Patterns', path: '/patterns', under: ['patterns'] },
  { label: 'Blocks', path: '/blocks', under: ['blocks', 'shells'] },
  { label: 'Tokens', path: '/tokens', under: ['tokens'] },
  { label: 'Materials', path: '/materials', under: ['materials'] },
  { label: 'Themes', path: '/themes', under: ['themes'] },
  { label: 'Compose', path: '/compose', under: ['compose'] },
  { label: 'Functions', path: '/functions', under: ['functions'] },
  { label: 'Stories', path: '/stories', under: ['stories'] },
  { label: 'Prototypes', path: '/prototypes', under: ['prototypes'] },
];

/** The page widths Settings offers besides Full (L-029), in px, widest first: a phone, a tablet and a laptop, each one of the widths check's grid walk visits (GRID_WIDTHS in scripts/site-check.mjs), so every width a visitor can pick is one the check holds the page to.
 *  A width is the one length on a page that is not a line in F (D36), so these are inputs, not tokens. site/index.html writes one option for each, and check holds the two equal. */
export const WIDTHS = [1280, 768, 380];

/** The blocks whose sheet shows them live in a frame, a document of their own, rather than in the page (D69, L-056: "Render them live in a frame"), each with its reason (D27: a named input). The frame's document is held once in the file (siteFrames in scripts/build/site-data.mjs) and given by site/site.js. */
export const FRAMED = {
  jig: 'block-jig looks its parts up by id in the whole document, and its example elides its panel, so the frame holds the built jig itself, the document Tune opens.',
  trigger: 'block-trigger floats over the viewport and keeps its place in storage, so in the page it would float over the sheet that documents it; the frame is its viewport, its example the document\'s body.',
};

/** What each material (MATERIALS in tokens/manifest.ts, D77) does, on massimo-v4's three settings (packages/ui/src/materials.ts, its table of lighting, transmission and delineation), each the word for what tokens/materials/materials.css draws: no manifest holds them (L-064), so they are written here, and check (scripts/site-check.mjs, materialSettingsFrom) derives each from that file's scopes and holds these to it (L-068).
 *  lighting: none or lit (a rim and a cast); transmission: opaque (no backdrop filter), frosted (the strongest blur) or clear (a weaker blur, bent at the rim by kit/core/lens.js in Chromium); delineation: fill (a ground) or line (a transparent ground, one line). `what` is the sentence the Materials tab prints. */
export const MATERIAL_SETTINGS = {
  flat: { lighting: 'none', transmission: 'opaque', delineation: 'fill', what: 'Colour only: every surface draws its own ground and edge, and nothing casts.' },
  physical: { lighting: 'lit', transmission: 'opaque', delineation: 'fill', what: 'One light from the top left: a rim, lit along the top and left, and a cast on what is lifted or floats, a well in what is flush; on the dark ground a faint sheen along the top edge.' },
  'liquid-glass': { lighting: 'lit', transmission: 'clear', delineation: 'fill', what: 'A clear pane lit from the top left over a slight, saturated blur on what is lifted or floats, its edge bending what is behind it where the browser draws a lens (Chromium); what holds text stays solid.' },
  'frosted-glass': { lighting: 'lit', transmission: 'frosted', delineation: 'fill', what: 'A frosted pane with a lit rim over a strong blur on what is lifted or floats; what holds text stays solid.' },
  outline: { lighting: 'none', transmission: 'opaque', delineation: 'line', what: 'No ground and no cast: one line round what is lifted or flush, and round what floats on its own ground.' },
};

/** The component that shows each relief (RELIEFS in tokens/manifest.ts) in the Materials tab's matrix, by id, with any attribute its example needs to be drawn in that relief: one plain part of each (a card, a text box, a slider's track, a card at the dialog level: the card for lifted, since the button's first example is primary, whose accent ground no material repaints), each of which check holds to reading its relief's roles (its manifest's tokens). */
export const RELIEF_SPECIMENS = {
  lifted: { component: 'card' },
  flush: { component: 'input', attrs: { placeholder: 'Email' } }, // the strip's cell is narrow: the example's "Work email" ran 2px past the text box in WebKit
  recessed: { component: 'slider' },
  floating: { component: 'card', attrs: { level: 'dialog' } },
};

/** What each cast of tokens/elevation is for: the heights' names of D82 (the user's: h1 chip, h2 raised, h3 popup, h4 overlay, h5 modal; inset-1 pressed, inset-2 a well) and the relief that casts it under a material (tokens/materials/materials.css), keyed by the cast's height; check holds the keys to the generated casts. */
export const CAST_USE = {
  h0: 'Nothing: it casts none.',
  h1: 'A chip.',
  h2: 'A raised part: a lifted surface under Physical and the glass materials.',
  h3: 'A popup.',
  h4: 'An overlay: a floating surface under Physical and the glass materials.',
  h5: 'A modal.',
  'inset-1': 'A pressed part.',
  'inset-2': 'A well: a flush or recessed part under Physical and the glass materials.',
};
/** The cast the Materials tab takes apart, layer by layer: h3, the popup's, the level massimo-v4's Surfaces page opens on (its default `popup`), with a contact layer and five key layers. */
export const TEARDOWN = 'h3';

/** The bento every theme is shown over on the Themes tab (the plan's "a card, a form, a dialog, a table", docs/loops/q29-theme/materials-themes.md): the first example of each, by layer and id, side by side in a frame of its own, since a theme applies on a document's root only (L-063). */
export const BENTO = [['components', 'card'], ['patterns', 'form'], ['patterns', 'dialog'], ['patterns', 'table']];
/** The members of the Theme type (tokens/themes/theme.ts) that name a theme or give a reason rather than set an input: the Themes tab's "What a theme sets" leaves them out. */
export const THEME_META = ['id', 'name', 'sentence', 'status', 'materialReason'];
/** The Materials tab's own sentences, one a part (L-064), written for this site; `{cast}` is TEARDOWN. */
export const MATERIALS_COPY = {
  reliefs: 'A part names its relief and the nearest data-material paints it. Each row below is one material over a striped strip: a card, a text box, a slider and a card at the dialog level, one part of each relief, the same size in every row.',
  casts: 'Every cast is a contact layer and key layers whose drop and blur double as their alpha halves, generated from the elevation constants, its lengths in M; the figures are each far layer\'s drop in px.',
  teardown: 'The {cast} cast, one layer a specimen and then the sum, which is the shadow drawn; the figures are px at 14px text and each alpha in light and dark.',
};

/** The patterns whose sheet shows them operable (L-105, the user's "actual functional examples"): an overlay drawn in a specimen is fixed to the viewport (a toast) or sits over the page (a dialog, a drawer), so a specimen is a trigger button and the pattern's own example, and site/site.js wires the button to the pattern's script (openDialog, toast()).
 *  The manifests' examples stay as they are: the headless and reach lines mount each one, and a dialog there is `open`, a toast region filled. The trigger markup is the site's, not the pattern's: `data-opens` names the dialog by id, `data-toast` carries the content, with `data-toast-action` and `data-toast-tone` (site/site.js reads them; no kit file does).
 *  A dialog or drawer: the example closed, with an id and a trigger before it, at 10, 14 and 22px (a dialog in the top layer takes the text size of its scope), and each other example at 14px. A toast: the region is the page's one, in the page's text size, so one size, each example's content, action and tone as a trigger, the examples that differ only by a state (hover, focus) dropped. */
export const operableMarkup = (r, markup) => {
  if (r.element === 'dialog') {
    const id = `${r.id}-live`;
    return `<ui-button data-opens="${id}">Open the ${r.id}</ui-button>${markup.replace(/(<dialog\b[^>]*?) open(?=[\s>])/, '$1').replace('<dialog ', `<dialog id="${id}" `)}`;
  }
  const content = /data-part="content">([^<]*)</.exec(markup)?.[1] ?? '', action = /data-part="action">([^<]*)</.exec(markup)?.[1], tone = /data-tone="([a-z]+)"/.exec(markup)?.[1];
  return `<ui-button data-toast="${content}"${action ? ` data-toast-action="${action}"` : ''}${tone ? ` data-toast-tone="${tone}"` : ''}>Show ${tone ? `${tone === 'information' ? 'an' : 'a'} ${tone}` : 'a'} toast</ui-button>`;
};
/** The specimens of an operable pattern, `{ first, more }` as `{ markup, size, caption, suffix }` lists (the specimens part and the examples part), or null for a pattern that shows its example as it is. */
export function operableSpecimens(r) {
  if (r.element !== 'dialog' && r.id !== 'toast') return null;
  const all = [{ title: 'Example', markup: r.example }, ...(r.examples ?? [])].map((e) => ({ title: e.title, markup: operableMarkup(r, e.markup) }));
  if (r.element === 'dialog') return { first: [10, 14, 22].map((size) => ({ markup: all[0].markup, size, caption: `${size}px`, suffix: `s${size}` })), more: all.slice(1).map((e, i) => ({ markup: e.markup, size: 14, caption: `${e.title}, 14px`, suffix: `e${i + 1}` })) };
  const unique = all.filter((e, i) => all.findIndex((x) => x.markup === e.markup) === i);
  return { first: [{ markup: unique[0].markup, size: 14, caption: '14px', suffix: 's14' }], more: unique.slice(1).map((e, i) => ({ markup: e.markup, size: 14, caption: `${e.title}, 14px`, suffix: `e${i + 1}` })) };
}
