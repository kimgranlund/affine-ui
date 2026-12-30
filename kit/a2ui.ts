/**
 * The A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/) mapped to Affine markup.
 * Plain data and types, no runtime code: a renderer or an agent that emits A2UI reads it to write Affine markup, and `npm run validate` then checks that markup.
 * Names are read from the manifests in the tree. A name marked `planned: true` is the one its brief gave, for an element not yet written when this table was; check it against the manifest.
 * Every choice here is a pick, not confirmed (the result.md of L-086 under docs/loops/stack).
 */

/** One A2UI property or variant and where it goes. */
export type A2uiMap = {
  /** The A2UI property, or `property=value` for a variant. */
  from: string;
  /** What to write in Affine: an attribute, a part, an element, or the rule to follow. Empty when `none` is set. */
  to: string;
  /** The reason, when the mapping is not one to one. */
  note?: string;
  /** Affine has no counterpart: the reason is in `note`. */
  none?: true;
  /** The attribute this property sets on the element, when it is one to one; the adapter (kit/core/a2ui.js) writes it, so `check` holds that it is a prop of one of the component's `tags`. A boolean prop is written as a bare attribute when true. */
  attr?: string;
  /** A2UI value to attribute value, where they differ (`borderless` is `quiet`); a value not listed is written as it is. */
  values?: Record<string, string>;
};

export type A2uiComponent = {
  /** The A2UI component name. */
  a2ui: string;
  /** The Affine element (`ui-*`), pattern (`hr.separator`) or block (`block-*`) it becomes. */
  affine: string;
  layer: 'component' | 'pattern' | 'block' | 'markup';
  /** True when the element was not yet in the tree when this table was written; the name is its brief's. */
  planned?: true;
  /** Every element the adapter may write for it, as a tag (`ui-button`) or a pattern's selector (`hr.separator`): the machine-readable form of `affine`, which `check` holds against the registries and the adapter's output against this list. */
  tags: string[];
  /** What one writes around it that A2UI has no name for. */
  note?: string;
  props: A2uiMap[];
};

export const a2uiBasicCatalog: A2uiComponent[] = [
  {
    a2ui: 'Text', affine: 'ui-text', layer: 'component', tags: ['ui-text'],
    note: 'Built as ui-text-role, renamed ui-text (the text-control base moved to kit/components/text-field/). The kit renders text as written; a renderer parses Markdown itself.', // L-081, renamed in L-088 (D87)
    props: [
      { from: 'text', to: 'the element\'s text content' },
      { from: 'variant=body', to: 'ui-text with no variant (the default)' },
      { from: 'variant=caption', to: 'ui-text variant="caption"', note: 'The label role in the muted colour.' },
      { from: 'variant=h1 to h5', to: 'ui-text variant: h1 display, h2 heading, h3 subheading, h4 title, h5 label', attr: 'variant', values: { h1: 'display', h2: 'heading', h3: 'subheading', h4: 'title', h5: 'label' }, note: 'By size, h1 the largest (the element\'s variants: body, caption, label, title, subheading, heading, display). The element sets the look, not the document outline: write the heading element yourself where an outline is wanted.' },
      { from: 'Markdown in text', to: '', none: true, note: 'The kit prints text as written. A renderer parses Markdown itself and writes the result as markup inside the element.' },
    ],
  },
  {
    a2ui: 'Image', affine: 'ui-image', layer: 'component', tags: ['ui-image'],
    props: [
      { from: 'url', to: 'src', attr: 'src', note: 'Checked by mediaUrl in kit/core/media.js; a refused URL draws nothing.' },
      { from: 'fit', to: 'fit', attr: 'fit', values: { scaleDown: 'scale-down' }, note: 'contain, cover, fill, none as written; scaleDown is scale-down.' },
      { from: 'variant=icon', to: 'variant="icon"', attr: 'variant', values: { smallFeature: 'small-feature', mediumFeature: 'medium-feature', largeFeature: 'large-feature' } },
      { from: 'variant=avatar', to: 'variant="avatar"' },
      { from: 'variant=smallFeature', to: 'variant="small-feature"', note: 'kebab-case.' },
      { from: 'variant=mediumFeature', to: 'variant="medium-feature"', note: 'The default, as in A2UI.' },
      { from: 'variant=largeFeature', to: 'variant="large-feature"' },
      { from: 'variant=header', to: 'variant="header"' },
      { from: 'alt (not in A2UI)', to: 'alt', attr: 'alt', note: 'Required unless alt="" marks the image decorative; A2UI has no alt, so a renderer writes alt="" or takes the text from the surrounding Text.' },
    ],
  },
  {
    a2ui: 'Icon', affine: 'ui-icon', layer: 'component', tags: ['ui-icon'],
    note: 'A2UI names Material Symbols; ui-icon loads Phosphor icons by name. See materialToPhosphor.',
    props: [
      { from: 'name', to: 'name', attr: 'name', note: 'Translate the name by materialToPhosphor, else by its rule. A name given as an SVG path (A2UI allows one) has no counterpart: register it with registerIcons().' },
    ],
  },
  {
    a2ui: 'Video', affine: 'video.video', layer: 'pattern', tags: ['video.video'],
    note: 'The native <video controls class="video">. The pattern runs no script: the renderer checks the URL with mediaUrl (kit/core/media.js) before it writes src.',
    props: [
      { from: 'url', to: 'src on the video element', note: 'After mediaUrl.' },
    ],
  },
  {
    a2ui: 'AudioPlayer', affine: 'audio.audio', layer: 'pattern', tags: ['audio.audio'],
    note: 'The native <audio controls class="audio">. Same URL rule as Video.',
    props: [
      { from: 'url', to: 'src on the audio element', note: 'After mediaUrl.' },
      { from: 'description', to: 'aria-label on the audio element', note: 'A native audio has no visible caption; a renderer that wants one writes a Text above it.' },
    ],
  },
  {
    a2ui: 'Row', affine: 'ui-stack row', layer: 'component', tags: ['ui-stack'],
    note: 'ui-stack with the row attribute. It wraps and centres its children on the cross axis.',
    props: [
      { from: 'children', to: 'the element\'s children' },
      { from: 'justify', to: '', none: true, note: 'ui-stack has no main-axis distribution: only a gap from the system\'s spaces. Space-between and the others take a page rule on the tag (display and justify-content), which the kit does not offer.' },
      { from: 'align', to: '', none: true, note: 'A row is centred on the cross axis and a column stretches; start, end and stretch on a row are not options. A page rule can set align-items.' },
    ],
  },
  {
    a2ui: 'Column', affine: 'ui-stack', layer: 'component', tags: ['ui-stack'],
    note: 'ui-stack with no row attribute.',
    props: [
      { from: 'children', to: 'the element\'s children' },
      { from: 'justify', to: '', none: true, note: 'As Row: no main-axis distribution.' },
      { from: 'align', to: '', none: true, note: 'As Row: no cross-axis choice.' },
    ],
  },
  {
    a2ui: 'List', affine: 'ui-list', layer: 'component', tags: ['ui-list'],
    props: [
      { from: 'children', to: 'the element\'s children' },
      { from: 'direction=vertical', to: 'orientation="vertical"', attr: 'orientation', note: 'The default.' },
      { from: 'direction=horizontal', to: 'orientation="horizontal"' },
      { from: 'align', to: '', none: true, note: 'As Row: no cross-axis choice.' },
    ],
  },
  {
    a2ui: 'Card', affine: 'ui-card', layer: 'component', tags: ['ui-card'],
    props: [
      { from: 'child', to: 'the card\'s body: write the child inside ui-card', note: 'A2UI\'s card holds one child; ui-card takes any number, so a Column inside it is the usual one.' },
    ],
  },
  {
    a2ui: 'Tabs', affine: 'ui-tabs', layer: 'component', tags: ['ui-tabs', 'ui-tab', 'ui-tab-panel'],
    props: [
      { from: 'tabs[].title', to: 'a ui-tab with a value, its text the title, inside the list part', note: 'The list is a div data-part="list" first in ui-tabs.' },
      { from: 'tabs[].child', to: 'a ui-tab-panel with the same value, the child inside it' },
    ],
  },
  {
    a2ui: 'Modal', affine: 'block-dialog', layer: 'block', tags: ['block-dialog', 'dialog.dialog', 'ui-button', 'ui-icon'],
    note: 'A block around dialog.dialog, a bottom sheet below the content measure (the block draws it), with an optional close part (data-part="close" in the dialog). Not ui-popover, which is not modal.', // built in L-085
    props: [
      { from: 'trigger', to: 'the trigger part (data-part="trigger")', note: 'The block puts aria-haspopup="dialog" on it and returns focus to it.' },
      { from: 'content', to: 'the dialog part (data-part="dialog"), its body' },
    ],
  },
  {
    a2ui: 'Divider', affine: 'hr.separator', layer: 'pattern', tags: ['hr.separator'],
    props: [
      { from: 'axis=horizontal', to: '<hr class="separator">', note: 'The default.' },
      { from: 'axis=vertical', to: '<hr class="separator" aria-orientation="vertical">', note: 'Needs a flex or grid row to stretch in.' },
    ],
  },
  {
    a2ui: 'Button', affine: 'ui-button', layer: 'component', tags: ['ui-button', 'ui-icon'],
    props: [
      { from: 'child', to: 'the button\'s content: text, or a ui-icon and text', note: 'A2UI\'s child is a component; ui-button takes text and an icon. An icon alone needs aria-label.' },
      { from: 'variant=default', to: 'variant="default"' },
      { from: 'variant=primary', to: 'variant="primary"' },
      { from: 'variant=borderless', to: 'variant="quiet"', attr: 'variant', values: { borderless: 'quiet' }, note: 'The quiet button has no border or ground until hovered.' },
      { from: 'action', to: '', none: true, note: 'An event the host handles: listen for click on the button. The kit has no action model; the agent bridge names actions of its own.' }, // D31
    ],
  },
  {
    a2ui: 'TextField', affine: 'ui-input, ui-textarea or ui-number', layer: 'component', tags: ['ui-field', 'ui-input', 'ui-textarea', 'ui-number'],
    note: 'Wrap the control in a ui-field for its label (A2UI\'s label).',
    props: [
      { from: 'label', to: 'the ui-field\'s label part' },
      { from: 'value', to: 'value (the attribute is defaultValue; the property is the live value)', attr: 'value' },
      { from: 'variant=shortText', to: 'ui-input' },
      { from: 'variant=longText', to: 'ui-textarea' },
      { from: 'variant=number', to: 'ui-number', note: 'min, max, step and unit when the host supplies them.' },
      { from: 'variant=obscured', to: '', none: true, note: 'A password field is outside the kit: the password type and autofill are left out, since no kit control wraps a native input.' }, // D22
      { from: 'validationRegexp', to: 'pattern on ui-input', attr: 'pattern', note: 'ui-input only; ui-textarea and ui-number have no pattern.' },
    ],
  },
  {
    a2ui: 'CheckBox', affine: 'ui-checkbox', layer: 'component', tags: ['ui-checkbox'],
    props: [
      { from: 'label', to: 'the text inside ui-checkbox' },
      { from: 'value', to: 'checked', attr: 'checked' },
    ],
  },
  {
    a2ui: 'ChoicePicker', affine: 'ui-radio-group, ui-checkbox-group, ui-toggle-group or ui-combobox', layer: 'component', tags: ['ui-field', 'ui-radio-group', 'ui-radio', 'ui-checkbox-group', 'ui-checkbox', 'ui-toggle-group', 'ui-button', 'ui-combobox', 'ui-option'],
    note: 'ui-checkbox-group is built (min and max are A2UI\'s minAllowedSelections and maxAllowedSelections). Choose by variant, displayStyle and filterable below; kit/choices.ts holds the general choice.', // L-080
    props: [
      { from: 'label', to: 'the ui-field\'s label part, or aria-label on the group' },
      { from: 'options[].label', to: 'the text of each ui-radio, ui-checkbox, ui-button (in a toggle group) or ui-option' },
      { from: 'options[].value', to: 'value on each of those' },
      { from: 'value', to: 'value on the group (the one value of a radio group; the checked values of a checkbox group; value on each pressed button of a toggle group)' },
      { from: 'variant=mutuallyExclusive, displayStyle=checkbox', to: 'ui-radio-group of ui-radio', note: 'A2UI shows a mutually exclusive choice as radios; the checkbox style has no meaning for one choice.' },
      { from: 'variant=mutuallyExclusive, displayStyle=chips', to: 'ui-toggle-group (without multiple)' },
      { from: 'variant=multipleSelection, displayStyle=checkbox', to: 'ui-checkbox-group of ui-checkbox' },
      { from: 'variant=multipleSelection, displayStyle=chips', to: 'ui-toggle-group multiple' },
      { from: 'filterable=true, variant=multipleSelection', to: 'ui-combobox multiple', note: 'Chips for the choices and a filter in the box; the options are ui-option.' },
      { from: 'filterable=true, variant=mutuallyExclusive', to: 'ui-combobox (one choice)', note: 'A combobox filters by what is typed; for no filter and a long list use ui-select.' },
    ],
  },
  {
    a2ui: 'Slider', affine: 'ui-slider', layer: 'component', tags: ['ui-field', 'ui-slider'],
    props: [
      { from: 'label', to: 'the ui-field\'s label part' },
      { from: 'min', to: 'min', attr: 'min' },
      { from: 'max', to: 'max', attr: 'max' },
      { from: 'value', to: 'value', attr: 'value' },
    ],
  },
  {
    a2ui: 'DateTimeInput', affine: 'ui-date-picker', layer: 'component', tags: ['ui-field', 'ui-date-picker'],
    props: [
      { from: 'label', to: 'the ui-field\'s label part' },
      { from: 'value', to: 'value', attr: 'value', note: 'ISO 8601: a date, a date and time, or a time, as mode reads it.' },
      { from: 'enableDate=true, enableTime=false', to: 'mode="date"', note: 'The default.' },
      { from: 'enableDate=true, enableTime=true', to: 'mode="datetime"' },
      { from: 'enableDate=false, enableTime=true', to: 'mode="time"' },
      { from: 'enableDate=false, enableTime=false', to: '', none: true, note: 'An input that shows neither a date nor a time has no meaning; a renderer treats it as an error.' },
      { from: 'min', to: 'min', attr: 'min' },
      { from: 'max', to: 'max', attr: 'max' },
    ],
  },
];

/**
 * Material Symbols to Phosphor, for the commonest A2UI icon names. The rule for the rest:
 * 1. Take the A2UI name (snake_case in Material Symbols, lowerCamel in some A2UI renderers) and make it kebab-case; if Phosphor has that name, use it.
 * 2. Else the nearest Phosphor icon by meaning, and say so in the renderer's log: a table of every name is not kept here.
 * 3. A name with no match draws nothing: ui-icon leaves a missing file blank, and a renderer adds an aria-label to the control that held it.
 */
export const materialToPhosphor: Record<string, string> = {
  home: 'house',
  search: 'magnifying-glass',
  settings: 'gear',
  menu: 'list',
  close: 'x',
  add: 'plus',
  remove: 'minus',
  check: 'check',
  done: 'check',
  delete: 'trash',
  edit: 'pencil-simple',
  save: 'floppy-disk',
  share: 'share-network',
  send: 'paper-plane-tilt',
  mail: 'envelope',
  email: 'envelope',
  phone: 'phone',
  call: 'phone',
  person: 'user',
  account_circle: 'user-circle',
  group: 'users',
  star: 'star',
  favorite: 'heart',
  info: 'info',
  warning: 'warning',
  error: 'warning-circle',
  help: 'question',
  visibility: 'eye',
  visibility_off: 'eye-slash',
  lock: 'lock',
  lock_open: 'lock-open',
  notifications: 'bell',
  calendar_today: 'calendar',
  event: 'calendar',
  schedule: 'clock',
  location_on: 'map-pin',
  shopping_cart: 'shopping-cart',
  download: 'download-simple',
  upload: 'upload-simple',
  refresh: 'arrow-clockwise',
  arrow_back: 'arrow-left',
  arrow_forward: 'arrow-right',
  arrow_upward: 'arrow-up',
  arrow_downward: 'arrow-down',
  expand_more: 'caret-down',
  expand_less: 'caret-up',
  chevron_left: 'caret-left',
  chevron_right: 'caret-right',
  more_vert: 'dots-three-vertical',
  more_horiz: 'dots-three',
  play_arrow: 'play',
  pause: 'pause',
  stop: 'stop',
  volume_up: 'speaker-high',
  attach_file: 'paperclip',
  link: 'link',
  content_copy: 'copy',
  print: 'printer',
  photo: 'image',
  camera_alt: 'camera',
  thumb_up: 'thumbs-up',
  thumb_down: 'thumbs-down',
};
