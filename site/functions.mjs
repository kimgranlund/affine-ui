// The Functions page's words: what each command, function and format is for, each an input named once (D27). Read by scripts/build/site-data.mjs, which adds the sources, and by site/pages.mjs.
// A signature is never written here: the page reads it from the source, and `check` fails on a name the source does not export and on an export of kit/core that is neither listed nor left out below.

/** What the page says before its tables. */
export const FUNCTIONS_WAYS = [
  'A command runs from the package that holds it, with `npx`: `npx -p @affine-ui/catalog affine-ui-validate page.html`. Each exits 0 when it did its work.',
  'A function is imported by its package and file, in a bundler or through an import map: `import { signal } from \'@affine-ui/kit/core/signals.js\'`. There is no index to import from, so a page loads only what it names.',
];

/** Each way to run a command, its package and what it does. A flag here is one the command's own usage line names (`check` holds it). */
export const COMMANDS = [
  { run: 'affine-ui-compose <file> \'<line>\'', from: '@affine-ui/compose', what: 'Runs one line on a design file and saves it; `-` reads lines from the standard input. Exits 1 where a line is refused, 2 where it could not run.' },
  { run: 'affine-ui-compose <file> --plan \'<line>\'', from: '@affine-ui/compose', what: 'Says what the line would change and keeps nothing.' },
  { run: 'affine-ui-compose <file> --json \'<line>\'', from: '@affine-ui/compose', what: 'Prints one JSON object with each line\'s whole result, for a script or CI. It works with `--plan`, `-` and `describe` too, and the exit codes stay the same.' },
  { run: 'affine-ui-compose <file> mcp', from: '@affine-ui/compose', what: 'Serves the file to an agent as an MCP server over standard input and output.' },
  { run: 'affine-ui-compose <file> preview [--port=N]', from: '@affine-ui/compose', what: 'Serves a local page of every screen in every state, redrawn on each change.' },
  { run: 'affine-ui-compose <file> chat [--model=M] [--effort=E] [--port=N]', from: '@affine-ui/compose', what: 'The preview with a chat that edits the design. It needs an Anthropic API key in the shell.' },
  { run: 'affine-ui-compose <file> import <page.html>', from: '@affine-ui/compose', what: 'Makes a screen of a whole HTML page. Scripts, styles and what else a design may not hold are left out and listed, each with its line.' },
  { run: 'affine-ui-compose <file> \'export @screen as=module\'', from: '@affine-ui/compose', what: 'Prints a screen as a JavaScript module: `mount(target, data)` draws it, `update(data, { state })` draws only what changed, and a flow calls your `go`. Without `as=module` it prints a static page with the sample data in it.' },
  { run: 'affine-ui-compose diff <before> <after>', from: '@affine-ui/compose', what: 'Says what differs between two design files, by id. With `--json`: `same`, both digests and the whole diff. Exits 0 whether they differ or not, 2 where a file cannot be read.' },
  { run: 'affine-ui-compose describe [topic]', from: '@affine-ui/compose', what: 'Lists every line, or spells out one command or one element.' },
  { run: 'affine-ui-validate [--fragment] [--json] <file|->', from: '@affine-ui/catalog', what: 'Checks markup against the kit: an error or advice a line, each error with its fix where one is known. `--json` prints them as one object. Exits 1 on an error, 2 where it could not run.' },
  { run: 'affine-ui-theme <file.json> --id <id>', from: '@affine-ui/tokens', what: 'Prints a theme\'s stylesheet from the token editor\'s JSON (sizes, colours, shadows) or a jig change set (constants only). Exits 1 with a sentence where it refuses.' },
];

const kit = (file) => ({ from: `@affine-ui/kit/core/${file}`, src: `kit/core/${file}` });
const compose = (file) => ({ from: `@affine-ui/compose/${file}`, src: `compose/${file}` });

/** The functions by what they are for, each group a table: the module, then its functions and what each does. */
export const FUNCTION_GROUPS = [
  { id: 'fn-state', modules: [
    { ...kit('signals.js'), list: {
      signal: 'A value to read and write through `.value`; what reads it follows it.', computed: 'A value derived from others, worked out when read and only after a source changed.',
      effect: 'Runs a function now and again after each value it read changes. Returns its stop.', scope: 'Owns every effect made inside its `run()`, so one call stops them all.',
      untracked: 'Reads values without following them.', settled: 'A promise of the moment the waiting effects have run.', scheduled: 'Whether effects are waiting to run.', isSignal: 'Whether a value is a signal or a computed.' } },
    { ...kit('context.js'), list: { createContext: 'Names a value that elements share down the tree, with its fallback.', provide: 'Gives a context\'s value to everything under an element, until the abort signal fires.', consume: 'The nearest provided value above an element, as a computed.' } },
    { ...kit('locale.js'), list: { provideLocale: 'Gives phrases, hour cycle, week start and numbering to everything under an element.', localeAt: 'The locale in force at a node, read once.', langOf: 'The nearest `lang` above a node.', phraseIn: 'A phrase\'s text under a given locale and language.', phraseAt: 'A phrase\'s text at a node, read once.' } },
  ] },
  { id: 'fn-markup', modules: [
    { ...kit('html.js'), list: { html: 'A template tag: markup with live values, listeners and properties.', render: 'Draws a template in a container and updates it in place on the next call. Returns its removal.', repeat: 'A keyed list whose items keep their elements when it is reordered.', when: 'One template or another, by a condition.', classes: 'Class names from an object of flags.' } },
    { ...kit('jsx.js'), list: { h: 'The JSX factory: describes an element and builds nothing.', For: 'A keyed list for JSX.', mount: 'Builds JSX and appends it to an element. Returns its removal.' } },
    { ...kit('prose.js'), list: { renderProse: 'Draws a Markdown answer in a `div.prose`, whole or as it streams, and never runs what it holds.' } },
  ] },
  { id: 'fn-page', modules: [
    { ...kit('loader.js'), list: { startLoader: 'Links an element\'s stylesheets and define file the first time its tag appears.' } },
    { ...kit('dialog.js'), list: { openDialog: 'Opens a `dialog` and gives a promise of its answer.' } },
    { ...kit('toast.js'), list: { toast: 'Shows a toast and gives a promise of how it ended: `action`, `dismiss` or `timeout`.' } },
    { ...kit('live.js'), list: { announce: 'Says a message to a screen reader, also over an open modal.' } },
    { ...kit('page-lock.js'), list: { lockPage: 'Holds the page still behind a `dialog` that is open as a modal, until the last one closes. `openDialog` calls it.' } },
    { ...kit('password.js'), list: { revealPassword: 'Makes a button show and hide a password field, and hides it again on submit. Returns its release.' } },
    { ...kit('copy.js'), list: { copyCode: 'Copies a code figure\'s text, says so, and gives a promise of whether it worked.' } },
    { ...kit('media.js'), list: { mediaUrl: 'A URL fit to load as media, or null for one that is not.' } },
    { ...kit('lens.js'), list: { startLens: 'Draws the liquid glass bend behind surfaces of a material.', lensSupported: 'Whether this browser can draw it.' } },
    { ...kit('specimens.js'), list: { fitSpecimens: 'Marks which figures of a `div.specimens` need a whole row.' } },
  ] },
  { id: 'fn-color', modules: [
    { from: '@affine-ui/tokens/scale.js', src: 'tokens/scale.js', list: { colorScale: 'Twelve steps, their alphas and the text on step 9, for light and dark, from one colour. With `neutral`, the colour only tints a grey.', scaleCss: 'Writes a scale as the tokens the kit reads, for a stylesheet after the token files.', hexOf: 'An OKLCH colour as `#rrggbb`.' } },
    { from: '@affine-ui/tokens/values.js', src: 'tokens/values.js', list: { tokenValues: 'Every length in px as a number at a font size, by its CSS name, with no browser. Constants you pass, or a whole design, move what derives from them.' } },
    { from: '@affine-ui/tokens/theme.js', src: 'tokens/theme.js', list: { themeCss: 'A design as a theme\'s stylesheet, the file `affine-ui-theme` writes. Throws an error that names every fault.', themeAttributes: 'What the page\'s root carries for that theme: its name, and a material or a scheme where the design has one.' } },
  ] },
  { id: 'fn-agent', modules: [
    { ...kit('agent.js'), list: { createAgent: 'Lets an agent read and operate the page\'s components, each step allowed or refused by your function.', agentTools: 'Its three tools as JSON Schema, for a model\'s API.', registerTools: 'Hands the tools to the browser\'s own agent, where it has one.' } },
    { ...kit('a2ui.js'), list: { createA2ui: 'Turns A2UI component JSON into the kit\'s markup, with a note for each thing left out.' } },
    { ...kit('change.js'), list: { withSource: 'Runs a change as made by a given source, so its events say who made it.', sourceOf: 'The source an event reads as.' } },
  ] },
  { id: 'fn-compose', modules: [
    { ...compose('api.js'), list: { createCompose: 'A design in JavaScript, with one function per command; the Compose page lists them.' } },
    { from: '@affine-ui/compose/world.js', src: 'scripts/build/packages.mjs', list: { loadWorld: 'What a design is judged by: the catalog, the validator, the constants and the themes. In Node, `doors/world.mjs` gives the same with no arguments.' } },
    { ...compose('session.js'), list: { createSession: 'The same design by lines: `run`, `dispatch`, `script`, `history` and `proposals`.', render: 'A result as the text a person reads.', TOOLS: 'The four tools a model gets, as JSON Schema.' } },
    { ...compose('document.js'), list: { empty: 'A new document.', digest: 'Sixteen hex digits that name a document\'s content.' } },
    { ...compose('doors/store.mjs'), list: { open: 'A design file as a session, replayed from its script.', save: 'Writes a session to its file.' } },
    { ...compose('doors/mcp.mjs'), list: { createMcp: 'The MCP server as a function from a message to its reply.', serveStdio: 'Runs it over two streams.' } },
    { ...compose('doors/preview.mjs'), list: { createPreview: 'The preview\'s pages for a file.', servePreview: 'Serves them on this machine.' } },
  ] },
  { id: 'fn-check', modules: [
    { from: '@affine-ui/catalog/bin/validate.mjs', src: 'scripts/validate.mjs', list: { validate: 'What is wrong with markup: `{ errors, advice }`, each with its rule, place and message.', parse: 'The parse the validator reads, as a browser would build it.', findings: 'The findings as `--json` prints them: each with its line number, and an error with its known fixes.', report: 'The findings as the command prints them.' } },
  ] },
  { id: 'fn-author', modules: [
    { ...kit('element.js'), list: { UIElement: 'The base of every element: props as signals, parts, states, and work tied to its place in the page.', define: 'Registers a tag unless it is taken.' } },
    { ...kit('form.js'), list: { UIFormElement: 'The base of a form control: its value, validity, reset and restore.' } },
    { ...kit('roving.js'), list: { roving: 'Arrow keys through a list, a menu or a group with one tab stop.', gridNav: 'Arrow keys through a grid\'s cells.' } },
    { ...kit('typeahead.js'), list: { typeahead: 'Typed letters move to the item that starts with them.' } },
    { ...kit('disclosure.js'), list: { disclosure: 'A trigger that shows and hides a target, with its ARIA kept true.' } },
    { ...kit('dismiss.js'), list: { dismissable: 'Closes a popup on Escape, a press outside or focus leaving, the innermost first.' } },
    { ...kit('popup.js'), list: { anchorPopup: 'Ties a popup\'s place to an anchor.', showPopup: 'Opens it in the top layer.', hidePopup: 'Closes it.', hoverIntent: 'Opens on hover after a delay and forgives a slanted path to the popup.' } },
    { ...kit('fit.js'), list: { fit: 'A state decided from a box: reads layout, then writes, again on each resize.', lengths: 'An element\'s box, padding and borders as numbers.', reveal: 'Scrolls by the least that shows an element.' } },
  ] },
];

/** The exports of kit/core the page leaves out, by module: `true` for a whole one. They are parts of the ones above, or a compiler calls them. */
export const FUNCTIONS_LEFT_OUT = {
  'kit/core/bind.js': true, 'kit/core/jsx-runtime.js': true, 'kit/core/modal.js': true,
  'kit/core/change.js': ['BEFORECHANGE', 'lastPointerType', 'lastInputType', 'pressedIn', 'heldIn', 'resolveSource'],
  'kit/core/context.js': ['ContextRequestEvent'], 'kit/core/jsx.js': ['Fragment'], 'kit/core/locale.js': ['LOCALE_DEFAULTS', 'LocaleContext'],
  'kit/core/popup.js': ['stepWidth', 'followRoom', 'ROOM', 'pinRoom', 'onToggle', 'relayToggle', 'triggerOf', 'inZone'],
  'kit/core/roving.js': ['drawnIn', 'drawnOnPage', 'itemsOf', 'disabledOf', 'toolbarOf'],
};

/** The shapes data travels in: the file or the call that gives it, what it holds and what reads it. */
export const FORMATS = [
  { name: 'Compose document file', at: '`affine-ui.compose/1`, a file you name', holds: '`format`, `ops`, `commands`, `digest`, `document` and `script`. The script is the record; the document is its result.', read: '`affine-ui-compose` and `open()`' },
  { name: 'Compose result', at: 'What each line returns', holds: '`ok`, `line` and `kind`, then `diff`, `steps` and `minted`, or `error` with a line that would have worked. A read gives its answer as `data`.', read: 'Your code, an agent' },
  { name: 'Compose command output', at: 'What `affine-ui-compose --json` prints', holds: '`ok`, `file`, `digest`, `notes` and `results`, one Compose result per line. Where it could not run: `ok` false and `failed`.', read: 'A script, CI' },
  { name: 'Compose registry', at: '`@affine-ui/compose/registry.json`', holds: '`commands` and `ops`: every command and primitive step, with its arguments as JSON Schema.', read: 'A tool that builds on Compose' },
  { name: 'Design', at: 'A flat object, from the token editor, an agent or your hand', holds: '`F`, `theme`, `scheme`, the six colours, `spacing`, `curvature` and any constant.', read: '`affine-ui-theme`, `themeCss()`, the token editor' },
  { name: 'Jig change set', at: '`jig.changeset/1`, from the jig or `theme export`', holds: '`base`, `context`, `changes` (each `home`, `from` and `to`) and `note`.', read: '`affine-ui-theme`, the jig' },
  { name: 'Validator result', at: '`affine-ui-validate --json`', holds: '`ok`, `file`, `errors` and `advice`; each finding has `id`, `tag`, `line`, `message`, and an error its `fixes`. `failed` says why it could not run.', read: 'A script, a build, an agent' },
  { name: 'Element schema', at: '`@affine-ui/catalog/schemas/<tag>.schema.json`', holds: 'JSON Schema of `{ tag, attributes, children }` for one element.', read: 'A model\'s structured output' },
  { name: 'Element entry', at: '`@affine-ui/catalog/entries/<tag>.json`', holds: 'One element whole: props, parts, events, states, rules and examples.', read: 'An agent, on demand' },
  { name: 'Catalog index', at: '`@affine-ui/catalog/index.json`', holds: '`items`, one short row each, `examples`, and a whole `page` to start from.', read: 'An agent, first' },
  { name: 'Catalog', at: '`@affine-ui/catalog/catalog.json`', holds: 'Every element, the choices between them and the corrections.', read: '`validate()`, Compose' },
  { name: 'A2UI mapping', at: '`@affine-ui/catalog/a2ui.json`', holds: '`components` and `icons`: which A2UI component is which element.', read: '`createA2ui()`' },
  { name: 'Token registry', at: '`@affine-ui/tokens/registry.json`', holds: '`groups` and `themes`: each token\'s formula, its line in F and when to use it.', read: 'An agent, a docs tool' },
  { name: 'Design tokens', at: '`@affine-ui/tokens/light.tokens.json` and `dark.tokens.json`', holds: 'Every token in the W3C Design Tokens format, resolved at 14px.', read: 'Figma and other token tools' },
  { name: 'Loader table', at: '`@affine-ui/kit/core/loader.data.js`', holds: 'The stylesheets and define file of each tag and pattern.', read: '`startLoader()`' },
];

/** The payloads the page prints. The build runs each input (scripts/build/site-data.mjs), so an output is what the code gives. */
export const PAYLOADS = {
  lines: ['screen add @home "Home"', 'add ui-button @save "Save" in @home variant=primary -- the first action'],
  refused: 'set @save variant=huge',
  call: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read', arguments: { line: 'show @home' } } },
  design: { F: '16px', accent: '#0f766e', curvature: 0.5 },
  changeSet: { $schema: 'jig.changeset/1', base: { version: '' }, context: { theme: 'affine' }, changes: [{ home: 'tokens/control/control.css --control-margin-offset', from: '-1px', to: '1px' }], note: 'Roomier controls' },
  a2ui: [{ id: 'root', component: 'Button', child: 'label', variant: 'primary' }, { id: 'label', component: 'Text', text: 'Save' }],
  ledes: {
    applied: 'A line that applied, as `run()` returns it:', refused: 'A line the kit refused. Nothing changed, and `teach` is where to look:',
    call: 'An MCP call to the server, and its reply:', design: 'A design, and the start of the theme `affine-ui-theme --id mine` makes of it:', changeSet: 'A change set, and the theme `affine-ui-theme --id mine` makes of it:', a2ui: 'A2UI components, and the markup `toMarkup(\'root\', list)` gives:',
  },
};

/** The roadmap, in the order suggested: functions that do not exist. Each says what today's code cannot do; none is decided. A row goes when its function is listed above; with no row the page has no roadmap. */
export const ROADMAP_LEDE = 'Suggestions, most useful first. None of these exists yet, and none is decided.';
export const ROADMAP = [
];
