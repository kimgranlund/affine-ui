// The suite page's entry: runs each kit/test/<name>.test.js in this order, then publishes window.results (scripts/check.mjs reads it).
// `?only=a,b` runs just those files, which is how `node scripts/check.mjs --only` runs less. Add a new test file to FILES.
import { results } from './harness.js';

export const FILES = [
  'templates', 'jsx', 'element', 'context', 'locale-core', 'input', 'text-field', 'select', 'switch', 'tokens', 'fonts', 'type-roles', 'checkbox', 'radio-group', 'checkbox-group', 'field',
  'field-group', 'button', 'button-theme-inputs', 'slider', 'number', 'join', 'geometry', 'icon', 'popup', 'drive', 'textarea', 'settled',
  'pattern-dialog', 'shell-app', 'block-jig', 'block-trigger',
  'change', 'beforechange', 'agent', 'agent-demo', 'demo-narrow',
  'pattern-table', 'pattern-scroller', 'pattern-badge', 'pattern-kbd', 'pattern-separator', 'pattern-sheet', 'pattern-index', 'pattern-tag', 'pattern-status', 'pattern-count', 'pattern-metric', 'pattern-password', 'pattern-grid', 'pattern-story', 'pattern-specimens',
  'popup-anchor', 'select-popup', 'popup-contract', 'popup-room',
  'roving', 'typeahead',
  'disclosure-core', 'dismiss', 'live',
  'conformance',
  'listbox', 'flush', 'combobox', 'toggle-group', 'toolbar', 'calendar', 'otp', 'date-picker',
  'pattern-alert', 'pattern-breadcrumb', 'pattern-pagination', 'pattern-item', 'pattern-empty', 'pattern-form', 'pattern-skeleton', 'pattern-drawer', 'pattern-video', 'pattern-audio', 'pattern-nav-item', 'pattern-chip', 'pattern-code', 'pattern-turn', 'pattern-prose', 'pattern-trace', 'prose-render',
  'tree', 'tree-item', 'grid', 'treegrid', 'carets-line',
  'popover',
  'tooltip', 'hover-card', 'pattern-toast',
  'disclosure',
  'menu', 'menu-item', 'context-menu', 'menubar',
  'accordion', 'tabs', 'tab', 'tab-panel',
  'pattern-preview', 'block-index', 'block-command', 'block-composer', 'block-composer-matches', 'block-nav-menu', 'block-dialog', 'block-transcript',
  'carousel', 'primitives',
  'avatar', 'progress', 'splitter',
  'spinner',
  'upload',
  'list', 'fit',
  'text', 'caret-placeholder',
  'media', 'image',
  'a2ui', 'loader',
  'locale', 'validation-messages',
  'hover-press',
  'materials',
  'surface-line',
  'materials-sheen',
  'lens', 'starters', 'corner-shape', 'theme-corners', 'nested-corner',
];
const only = new URLSearchParams(location.search).get('only');
const wanted = only === null ? FILES : FILES.filter((f) => only.split(',').includes(f));
// One after another: a test file awaits at its top level, and siblings of a static import would run side by side.
const ran = [], seconds = {};
for (const f of wanted) { const began = performance.now(); await import(`./${f}.test.js`); seconds[f] = (performance.now() - began) / 1000; ran.push(f); }

window.suiteFiles = FILES;
window.suiteRan = ran; // what this page imported: scripts/check.mjs compares it with what it gave the page
window.suiteSeconds = seconds; // what each file took: scripts/check/suite-costs.mjs splits the suite by these
window.results = results;
document.body.append(Object.assign(document.createElement('pre'), { textContent: results.map((r) => `${r.ok ? 'pass' : 'FAIL'}  ${r.name}${r.ok ? '' : '\n      ' + r.error}`).join('\n') }));
