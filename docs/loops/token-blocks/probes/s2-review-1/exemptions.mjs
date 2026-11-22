// Review probe, S2 of the token-blocks loop: the two places a styling rule may declare a channel (rule f), which no fixture of the self-test exercises,
// written as the plan's S5 (join) and S8 (slider) describe them. Expected: no problem for either, and a problem once the declaration moves off its allowed place.
// node exemptions.mjs <worktree>
import { load } from './harness.mjs';
const tree = process.argv[2];
if (!tree) { console.error('usage: node exemptions.mjs <worktree>'); process.exit(2); }
const { blockProblems } = await load(tree);
const join = `/* <ui-join> */
@layer kit {
  /* tokens */
  ui-join {
    --_join-radius: var(--join-radius, var(--control-radius, 0.625em));
    --_join-overlap: var(--join-overlap, calc(-1 * var(--border, 1px)));
  }
  ui-join { display: flex; min-width: 0; }
  ui-join[hidden] { display: none !important; }
  ui-join > * { --radius-start: 0px; --radius-end: 0px; }
  ui-join > :first-child { --radius-start: var(--_join-radius); }
  ui-join > :last-child { --radius-end: var(--_join-radius); }
  ui-join > :not(:first-child) { margin-inline-start: var(--_join-overlap); }
  ui-join > :is(ui-input, ui-number) { flex: 1 1 auto; }
}
`;
const joinProps = [{ name: '--join-radius', default: 'var(--control-radius, 0.625em)' }, { name: '--join-overlap', default: 'calc(-1 * var(--border, 1px))' }];
const slider = `/* <ui-slider> */
@layer kit {
  /* tokens */
  ui-slider {
    --_slider-width: var(--slider-width, 12em);
    --_slider-height: var(--slider-height, var(--control-height, 2.375em));
    --_slider-thumb-width: var(--slider-thumb-width, var(--text-edge, 0.875em));
    --_slider-track-height: var(--slider-track-height, calc(var(--margin, 0.4375em) + var(--border, 1px)));
    --_slider-fill: var(--slider-fill, var(--color-ink, black));
    --_slider-track-bg: var(--slider-track-bg, var(--color-track, lightgray));
    --_slider-focus-offset: var(--slider-focus-offset, 2px);
    --_slider-disabled-opacity: var(--slider-disabled-opacity, 0.45);
  }
  ui-slider { position: relative; width: var(--_slider-width); height: var(--_slider-height);
    --tw: var(--_slider-thumb-width); --th: var(--_slider-track-height);
    --at: calc(var(--tw) / 2 + var(--pn, 0.5) * (100% - var(--tw))); }
  ui-slider > [data-part="track"] { top: calc((var(--_slider-height) - var(--th)) / 2); height: var(--th); border-radius: calc(var(--th) / 2);
    background: linear-gradient(to right, var(--_slider-fill) 0, var(--_slider-fill) calc(var(--at) - var(--tw)), transparent calc(var(--at) - var(--tw)), var(--_slider-track-bg) 100%); }
  ui-slider:focus-visible { outline-offset: var(--_slider-focus-offset); }
  ui-slider:state(disabled) { opacity: var(--_slider-disabled-opacity); cursor: default; }
}
`;
const sliderProps = [['width', '12em'], ['height', 'var(--control-height, 2.375em)'], ['thumb-width', 'var(--text-edge, 0.875em)'], ['track-height', 'calc(var(--margin, 0.4375em) + var(--border, 1px))'], ['fill', 'var(--color-ink, black)'], ['track-bg', 'var(--color-track, lightgray)'], ['focus-offset', '2px'], ['disabled-opacity', '0.45']].map(([r, d]) => ({ name: `--slider-${r}`, default: d }));
const call = (id, raw, properties, file = `${id}/${id}.css`) => blockProblems({ c: { id, tag: `ui-${id}`, properties }, ids: ['join', 'slider', 'button'], own: [{ file, raw }], base: [], all: [] });
const show = (what, got, predicted) => console.log(`${got.length ? 'caught' : 'passes'} (predicted ${predicted})  ${what}${got.length ? '\n    ' + got.map((p) => p.slice(0, 200)).join('\n    ') : ''}`);
show('join.css as S5 describes it', call('join', join, joinProps), 'passes');
show('the same text as another component file (button/button.css, id join)', call('join', join, joinProps, 'button/button.css'), 'caught');
show('slider.css as S8 describes it', call('slider', slider, sliderProps), 'passes');
show('slider: --tw moved to `ui-slider > [data-part="track"]`', call('slider', slider.replace('height: var(--th); border-radius', '--tw: 1px; height: var(--th); border-radius'), sliderProps), 'caught');
show('slider: the bare-tag selector written `ui-slider:not([hidden])`', call('slider', slider.replace('ui-slider { position', 'ui-slider:not([hidden]) { position'), sliderProps), 'caught');
show('slider: --popup-x declared on the bare tag (a channel, but not one of its three)', call('slider', slider.replace('--tw: var(--_slider-thumb-width);', '--tw: var(--_slider-thumb-width); --popup-x: 0px;'), sliderProps), 'caught');

// Rule (c) against the real token list: the self-test injects a made-up token name; here the name is one tokens/ really declares.
const { allTokens } = await load(tree);
const sw = `/* <ui-switch> */
@layer kit {
  /* tokens */
  ui-switch {
    --_switch-width: var(--switch-width, var(--slot, 1.5em));
  }
  ui-switch { width: var(--_switch-width); }
}
`;
console.log(`tokens/ declares --switch-width: ${allTokens.has('--switch-width')}`);
show('switch: a block line `--_switch-width: var(--switch-width, …)`', call('switch', sw, [{ name: '--switch-width', default: 'var(--slot, 1.5em)' }]), 'caught');
