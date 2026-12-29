// A story: its source is this file (site/stories/registry.mjs lists it). The blocks are every-length.mjs's: lede, p, figure, formula, specimens (the worked example at three text sizes), tiers (the same example in each tier, its figures from the formulas) and pair (the manifests' own counter-examples, word for word). Every figure is computed; none is typed here.
const EXAMPLE = '<ui-card level="dialog" heading="Invite people"><ui-card heading="By link"><ui-field label="Link" help="Anyone who has it can join."><ui-input name="link" placeholder="affine.ui/join"><span data-part="text"></span><ui-button size="sm">Copy</ui-button></ui-input></ui-field><p>Shared with <span class="badge" data-tone="accent">3 people</span></p></ui-card><div data-part="actions"><ui-button variant="primary">Done</ui-button></div></ui-card>';

export default {
  slug: 'nesting',
  title: 'Nesting and composition',
  summary: 'Five settings nest, five groups of element sit in them, and four kit layers compose them. One example is traced through all of it.',
  parts: [
    { id: 'axes', label: 'What nests', blocks: [
      { lede: 'A box has a value on five axes. A box inside it takes the same values until it sets its own.' },
      { p: 'Text size. `class="scope"`, or a font size on any element, sets F. Every length inside is a line of the nearest F, so a control is as tall as the text around it makes it.' },
      { p: 'Container level. It sets the room a box gives its children and the rung it paints. A surface paints one rung over the page with a line border. A dialog paints the top rung with an edge border. A part, a control, a field and a group paint nothing and show their host.' },
      { p: 'Corners follow the levels. A part inside a control takes the control radius r less one margin M; a surface takes half the control height H, and a dialog one margin more. A dialog is its own level, padded by H, and not a step of the spacing chain.' },
      { formula: 'nested r − M · control r · surface H / 2 · dialog H / 2 + M' },
      { p: 'Those are the defaults. The surface\'s corner is a share of H, `--radius-surface-factor`, and the dialog\'s step a multiple of M, `--radius-corner-factor`: a theme may set either, as Square and Dense sets both to 0 for square cards and dialogs around square controls.' },
      { p: 'Tier. It multiplies the space around content and steps the text size up. It acts in full at the page and between sections, at half strength inside a surface, and not at all inside a group or a control. The Three tiers story shows it.' },
      { p: 'Relief and material. Relief says how a surface sits: lifted, flush, recessed or floating. A material, set by `data-material` on a root or a scope, says what each relief is made of; the nearest one wins. A material changes paint only, never a rung or a length.' },
      { figure: 'A part keeps its own rung wherever it sits. Under Physical and glass, a default button takes the rung above what it sits on.' },
    ] },
    { id: 'groups', label: 'Five groups', blocks: [
      { lede: 'The kit\'s elements fall into five groups by what they do in a page. The groups are this story\'s. A manifest names `kinds` and says what each of its parts accepts.' },
      { p: 'Inline. Words and small marks in a line: `ui-text`, `span.badge`, `span.tag` and `kbd.kbd`. The last three are each one nested control tall, `--small-nested-height`, which is S.' },
      { p: 'Controls. A control is H tall and its ends are cells: a glyph, a chevron or a button fills a square cell inside the border, H − 2B wide, and an empty end is two margins, 2M. A control may hold smaller ones. In a `ui-input` a button is `size="sm"`, one slot tall with the nested corner, and a switch or a check box is md or sm.' },
      { p: 'Collections. A row repeated in a container: `ui-option`, `ui-menu-item`, `ui-tab`, `ui-tree-item`. An option, a menu item and a tree item are a control tall by default. An option and a menu item take the nested corner, r − M, which is their list\'s corner less its padding: a list is rounded r and pads its rows M from its outer edge (a border and an inset), so a row\'s corner is concentric with the list\'s. A row works only inside the container its manifest names in `within`: a select\'s list, a listbox or a combo box\'s list for an option; a menu or a menubar for a menu item; the tabs\' list for a tab; a tree for a tree item.' },
      { p: 'Containers. A container holds other things and sets the level they sit in. `ui-card` is a surface: it pads by `--levels-surface-padding`, takes `--radius-surface`, draws a line border and spaces its children by one gap. Its heading and description go in the head part. With `level="dialog"` it takes the dialog\'s padding, corner and edge. The dialog and drawer patterns and every popup sit at the dialog level.' },
      { p: 'Layout. Elements that place their children with the system\'s space: `ui-stack`, whose `gap` is a level\'s own (field, group, row, surface, section, page), `ui-list`, `ui-join`, `ui-field-group` and `ui-tier`. The page is twelve columns of `tokens/page`, and `shell-app` frames it.' },
    ] },
    { id: 'example', label: 'One example, traced', blocks: [
      { lede: 'A dialog\'s box holds a card, the card holds a field, the field holds an input, and the input holds a button. A badge sits in the card.' },
      { specimens: [10, 14, 22].map((size) => ({ markup: EXAMPLE, size, caption: `${size}px text` })) },
      { p: 'The outer card is level dialog. It reads `--levels-dialog-padding` and `--radius-dialog`. The card in it is a surface and reads `--levels-surface-padding` and `--radius-surface`.' },
      { p: 'The field sets its label, control and help one `--levels-field-gap` apart. The input is a control: `--control-height` tall, `--radius-control` at its corners.' },
      { p: 'The button in the input is small. It is `--small-nested-height` tall and takes `--radius-nested`, which is r − M and so is the same at every F. The badge is `--small-nested-height` tall too, and takes the control radius, at most half its height.' },
      { link: { to: '/components/card', text: 'ui-card', then: 'has the surface and the dialog level in its sheet.' } },
      { figure: 'Each box reads the tokens of its own scope and nothing of the box around it. This is the builder\'s reading of the stylesheets.' },
    ] },
    { id: 'tiers', label: 'The same example in each tier', blocks: [
      { lede: 'A tier changes F for what is inside it. Everything above follows. The Product column is the example at 14px text, so its figures are those of the middle specimen above.' },
      { tiers: {
        size: 14,
        markup: '<ui-tier tier="{tier}">' + EXAMPLE + '</ui-tier>',
        tokens: ['--control-height', '--small-nested-height', '--radius-control', '--radius-nested', '--radius-surface', '--radius-dialog', '--levels-field-gap', '--levels-surface-padding', '--levels-dialog-padding'],
      } },
      { p: 'Heights, gaps and corners move with the tier\'s text size. The padding of a surface or a dialog counts the multiplier at half strength, floored at one. The nested radius is one value in every column.' },
    ] },
    { id: 'layers', label: 'Four kit layers', blocks: [
      { lede: 'Each kit layer composes what it needs from the ones named here. It is not one chain.' },
      { p: 'A component is a light-DOM element with a class, a stylesheet and a manifest. Some hold others: a select holds options, a card holds anything.' },
      { p: 'A pattern is a native element with a class, such as `dialog.dialog` or `span.badge`, and has no tag of its own. Blocks, shells and pages use patterns. A component never does.' },
      { p: 'A block is `block-<id>`. It composes components and patterns into one piece of a page. The page writes its regions as `data-part` children and the block wires them. Its manifest names its container level: the nav menu is a region, the jig a page.' },
      { p: 'A shell is the frame of a page. `shell-app` has a sidebar, a header and a main. It uses components and patterns, and nothing in the kit uses it.' },
      { p: 'A define file registers its own tag only. A block\'s define file also brings in what the block uses, so a page imports the block alone; a container component needs the define files of its items.' },
    ] },
    { id: 'composing', label: 'What a page may nest', blocks: [
      { lede: 'A manifest names what each part accepts, as kinds, `text` or native tags, and `npm run validate` holds markup to it. A wrong nest is an error before it is a bug.' },
      { pair: {
        lede: 'A card\'s actions part accepts actions and links.',
        dont: { kind: 'html', title: 'A text field in the actions', text: '<ui-card heading="Invite"><div data-part="actions"><ui-input aria-label="Email"></ui-input></div></ui-card>' },
        do: { kind: 'html', title: 'The field in the body', text: '<ui-card heading="Invite"><ui-input aria-label="Email"></ui-input><div data-part="actions"><ui-button variant="primary">Send</ui-button></div></ui-card>' },
      } },
      { pair: {
        lede: 'A card spaces its children by one gap, so the title and its sentence go together in the head part.',
        dont: { kind: 'html', title: 'A description directly in the card', text: '<ui-card heading="Invite by link"><p data-part="description">Share one link.</p></ui-card>' },
        do: { kind: 'html', title: 'The description in the head', text: '<ui-card heading="Invite by link"><div data-part="head"><p data-part="description">Share one link.</p></div></ui-card>' },
      } },
      { pair: {
        lede: 'A control nested in an input is small.',
        dont: { kind: 'html', title: 'A button inside an input that is not small', text: '<ui-input name="code" aria-label="Invite code"><span data-part="text"></span><ui-button>Paste</ui-button></ui-input>' },
        do: { kind: 'html', title: 'The small button', text: '<ui-input name="code" aria-label="Invite code"><span data-part="text"></span><ui-button size="sm">Paste</ui-button></ui-input>' },
      } },
      { pair: {
        lede: 'A field names one control.',
        dont: { kind: 'html', title: 'Two controls in one field', text: '<ui-field label="Name"><ui-input name="first"></ui-input><ui-input name="last" aria-label="Last name"></ui-input></ui-field>' },
        do: { kind: 'html', title: 'A field each', text: '<ui-field label="First name"><ui-input name="first"></ui-input></ui-field><ui-field label="Last name"><ui-input name="last"></ui-input></ui-field>' },
      } },
      { p: 'No kit control holds a native control. A page\'s own native control sits only in a layout-only element: one whose kinds are field, group, surface or page. Interactive content does not nest in a link or a button.' },
      { figure: 'Read the sheets: `#/components/card`, `#/components/field`, `#/components/input`, `#/patterns/dialog`, `#/blocks/command`, `#/shells/app`, `#/tokens/radius`, `#/tokens/levels`, `#/tokens/materials` and `#/stories/three-tiers`.' },
    ] },
  ],
};
