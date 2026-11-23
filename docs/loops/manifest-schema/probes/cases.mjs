// usage: node cases.mjs <worktree>  — markup against the catalog as it will be after migration (migrated.mjs). Prints error and advice ids per case.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { migrated } from './migrated.mjs';
const wt = process.argv[2];
const { validate } = await import(pathToFileURL(join(wt, 'scripts/validate.mjs')).href);
const cat = await migrated(wt);
const opt = '<div data-part="list"><ui-option value="a">A</ui-option></div>';
const cases = [
  // [expectation, markup, mode]
  ['BREAKS, must error: unknown tag nested', '<ui-button>x<ui-foo></ui-foo></ui-button>'],
  ['BREAKS: unknown attr', '<ui-button colour="red">x</ui-button>'],
  ['BREAKS: enum case', '<ui-button variant="Primary">x</ui-button>'],
  ['BREAKS: part twice (list)', `<ui-select aria-label="r">${opt}${opt}</ui-select>`],
  ['BREAKS: two icons in select', `<ui-select aria-label="r"><ui-icon name="a"></ui-icon><ui-icon name="b"></ui-icon>${opt}</ui-select>`],
  ['BREAKS: option direct child of select', '<ui-select aria-label="r"><ui-option value="a">A</ui-option></ui-select>'],
  ['BREAKS: option in a card', '<ui-card><ui-option value="a">A</ui-option></ui-card>'],
  ['BREAKS: option in a radio-group', '<ui-radio-group aria-label="r"><ui-option value="a">A</ui-option></ui-radio-group>'],
  ['BREAKS: radio alone', '<ui-radio value="a">A</ui-radio>'],
  ['BREAKS: radio in a select list', `<ui-select aria-label="r"><div data-part="list"><ui-radio value="a">A</ui-radio></div></ui-select>`],
  ['BREAKS: radio no value', '<ui-radio-group aria-label="r"><ui-radio>A</ui-radio></ui-radio-group>'],
  ['BREAKS: button in button', '<ui-button><ui-button>in</ui-button>out</ui-button>'],
  ['BREAKS?: button in button through a span', '<ui-button><span><ui-button>in</ui-button></span>out</ui-button>'],
  ['BREAKS?: link in button through a span', '<ui-button><span><a href="/x">in</a></span>out</ui-button>'],
  ['BREAKS?: button in a native a', '<a href="/x"><ui-button>in</ui-button></a>'],
  ['BREAKS?: button in a native button', '<button><ui-button>in</ui-button></button>'],
  ['BREAKS?: checkbox in a checkbox via span', '<ui-checkbox><span><ui-checkbox>in</ui-checkbox></span>out</ui-checkbox>'],
  ['BREAKS: native input in ui-input', '<ui-input aria-label="n"><input></ui-input>'],
  ['BREAKS: native input deep in ui-button', '<ui-button><span><input></span>x</ui-button>'],
  ['BREAKS: native select in radio-group', '<ui-radio-group aria-label="r"><select></select></ui-radio-group>'],
  ['BREAKS: native textarea in option', `<ui-select aria-label="r"><div data-part="list"><ui-option value="a">A<textarea></textarea></ui-option></div></ui-select>`],
  ['BREAKS: native button in ui-checkbox', '<ui-checkbox>x<span><button>b</button></span></ui-checkbox>'],
  ['BREAKS: icon-only button', '<ui-button><ui-icon name="trash"></ui-icon></ui-button>'],
  ['BREAKS?: icon-only button via span', '<ui-button><span><ui-icon name="trash"></ui-icon></span></ui-button>'],
  ['BREAKS?: icon-only button with title only', '<ui-button title="Delete"><ui-icon name="trash"></ui-icon></ui-button>'],
  ['BREAKS?: empty button', '<ui-button></ui-button>'],
  ['BREAKS: input no name', '<ui-input name="e"></ui-input>'],
  ['BREAKS: input placeholder only', '<ui-input placeholder="Email"></ui-input>'],
  ['BREAKS: select/number/textarea/slider/radio-group no name', `<ui-select>${opt}</ui-select><ui-number></ui-number><ui-textarea></ui-textarea><ui-slider></ui-slider><ui-radio-group><ui-radio value="a">A</ui-radio></ui-radio-group>`],
  ['BREAKS: empty option / checkbox / switch / radio', `<ui-select aria-label="r"><div data-part="list"><ui-option value="a"></ui-option></div></ui-select><ui-checkbox></ui-checkbox><ui-switch></ui-switch><ui-radio-group aria-label="r"><ui-radio value="a"></ui-radio></ui-radio-group>`],
  ['BREAKS: field no label with a control', '<ui-field><ui-input name="e"></ui-input></ui-field>'],
  ['BREAKS: field two controls', '<ui-field label="x"><ui-input name="a"></ui-input><ui-select name="b">' + opt + '</ui-select></ui-field>'],
  ['BREAKS: field two native', '<ui-field label="x"><input><select></select></ui-field>'],
  ['BREAKS: big button in input', '<ui-input aria-label="q"><ui-button>Go</ui-button></ui-input>'],
  ['BREAKS?: big button in input via span', '<ui-input aria-label="q"><span><ui-button>Go</ui-button></span></ui-input>'],
  ['BREAKS: select in join', `<ui-join><ui-input aria-label="a"></ui-input><ui-select aria-label="r">${opt}</ui-select></ui-join>`],
  ['BREAKS: number in join', `<ui-join><ui-number aria-label="a"></ui-number><ui-button>Go</ui-button></ui-join>`],
  ['BREAKS: boolean true', '<ui-button disabled="true">x</ui-button>'],
  ['BREAKS: number attr', '<ui-slider aria-label="v" min="low"></ui-slider>'],
  ['BREAKS: unknown part', '<ui-card><div data-part="footer">x</div></ui-card>'],
  ['BREAKS: onclick', '<ui-button onclick="x()">x</ui-button>'],
  // fine markup
  ['FINE: input with a leading icon (its own example)', '<ui-input aria-label="Email"><ui-icon name="envelope-simple"></ui-icon></ui-input>'],
  ['FINE: field with no label, a row of actions (field manifest, part "")', '<ui-field><div class="bar"><ui-button type="submit">Save</ui-button></div></ui-field>'],
  ['FINE: field with no label, a button', '<ui-field><ui-button type="submit">Save</ui-button></ui-field>'],
  ['FINE: checkbox named by aria-label (its a11y.name)', '<ui-checkbox name="a" aria-label="Select row"></ui-checkbox>'],
  ['FINE: switch named by aria-label', '<ui-switch name="a" aria-label="Regex"></ui-switch>'],
  ['FINE: switch in input, small', '<ui-input aria-label="q"><span data-part="text"></span><ui-switch size="sm">Regex</ui-switch></ui-input>'],
  ['FINE: icon svg of the author\'s own', '<ui-icon><svg viewBox="0 0 256 256"><path d="M0 0h256v256z"/></svg></ui-icon>'],
  ['FINE: icon svg, closed path', '<ui-icon><svg viewBox="0 0 256 256"><path d="M0 0h256v256z"></path></svg></ui-icon>'],
  ['FINE: form= on a form control', '<ui-button form="f" type="submit">Go</ui-button><ui-input form="f" aria-label="x"></ui-input>'],
  ['FINE: inputmode / spellcheck on ui-input (its note: an author\'s own attribute wins)', '<ui-input aria-label="x" inputmode="numeric" spellcheck="true"></ui-input>'],
  ['FINE: label wraps input', '<label>Name <ui-input name="n"></ui-input></label>'],
  ['FINE: slider in field', '<ui-field label="Volume"><ui-slider name="v"></ui-slider></ui-field>'],
  ['FINE: radio group in field', '<ui-field label="Plan"><ui-radio-group name="p"><ui-radio value="a">A</ui-radio></ui-radio-group></ui-field>'],
  ['FINE: radio group in field-group', '<ui-field-group heading="Plan"><ui-radio-group name="p" aria-label="Plan"><ui-radio value="a">A</ui-radio></ui-radio-group></ui-field-group>'],
  ['FINE: radios in a stack in the group', '<ui-radio-group aria-label="p"><ui-stack><ui-radio value="a">A</ui-radio></ui-stack></ui-radio-group>'],
  ['FINE: native control in field in card', '<ui-card heading="x"><ui-field label="a"><input name="a"></ui-field></ui-card>'],
  ['FINE: link in card actions', '<ui-card heading="x"><div data-part="actions"><a href="/x">More</a></div></ui-card>'],
  ['FINE: option with icon', `<ui-select aria-label="r"><ui-icon name="globe"></ui-icon><div data-part="list"><ui-option value="a"><ui-icon name="x"></ui-icon>A</ui-option></div></ui-select>`],
  ['FINE: number with unit', '<ui-field label="Width"><ui-number name="w" value="3"><span data-part="unit">px</span></ui-number></ui-field>'],
  ['FINE: join input + button', '<ui-join><ui-input aria-label="a"></ui-input><ui-button>Go</ui-button></ui-join>'],
  ['FINE: unclosed p and li', '<ui-card heading="x"><ul><li>a<li>b</ul><p>text</ui-card>'],
  ['FINE: named entity', '<ui-button>Next &rarr;</ui-button><ui-button>&copy;</ui-button>'],
  ['FINE: tier, stack, hr, img', '<ui-tier tier="content"><ui-stack><img src="a.png" alt=""><hr><p>x</p></ui-stack></ui-tier>'],
  ['FINE: a table in a card', '<ui-card heading="x"><table><tr><td>a</td></tr></table></ui-card>'],
];
for (const [what, markup, mode] of cases) {
  const r = validate(markup, cat, mode ?? {});
  console.log(`${what}\n    errors [${r.errors.map((e) => e.id).join(', ')}]  advice [${r.advice.map((e) => e.id).join(', ')}]`);
  if (what.startsWith('FINE') && r.errors.length) for (const e of r.errors) console.log(`    ! ${e.id} ${e.at}: ${e.message}`);
}
