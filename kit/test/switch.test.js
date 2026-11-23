import { eq, test, mount, data } from './harness.js';

await test('ui-switch: the track and its thumb change state over the motion tokens: 0.12s, ease', async () => {
  const sw = await mount('<ui-switch>Public</ui-switch>');
  const track = sw.querySelector('[data-part="track"]');
  const read = (style) => [style.transitionDuration, style.transitionTimingFunction];
  eq([read(getComputedStyle(track)), read(getComputedStyle(track, '::before'))], [['0.12s', 'ease'], ['0.12s', 'ease']], 'the track and its thumb');
  // Derived from its own properties, at F = 14 (slot 20, mark 16, track 28, thumb 12, padding 2): one size set moves the rest.
  const box = async (tag, style, on) => {
    const root = await mount(`<div class="scope" style="font-size:14px"><${tag} ${on ? 'checked' : ''} style="${style}">x</${tag}></div>`);
    const el = root.firstElementChild, part = el.firstElementChild, r = (e) => e.getBoundingClientRect();
    return { el, part, row: r(el).height, inside: r(part).top >= r(el).top && r(part).bottom <= r(el).bottom, mark: r(part), margin: parseFloat(getComputedStyle(part).marginTop), inner: (pseudo) => getComputedStyle(part, pseudo) };
  };
  // The row is the larger of the slot and the mark: an oversized mark grows it, a smaller one leaves it at the slot with the margin that centres the mark.
  let b = await box('ui-checkbox', '--checkbox-mark-size:30px');
  eq([b.margin, b.mark.width, b.row, b.inside, parseFloat(getComputedStyle(b.part.querySelector('svg')).width)], [0, 30, 30, true, 26], 'a checkbox mark of 30px: the row grows to it, no margin, the tick is the mark minus four borders');
  b = await box('ui-checkbox', '--checkbox-mark-size:12px');
  eq([b.margin, b.row, b.inside, (await box('ui-checkbox', '')).row], [4, 20, true, 20], 'a checkbox mark of 12px leaves the row at the slot, 20, with a margin of 4; with nothing set the row is the slot');
  b = await box('ui-radio', '--radio-mark-size:30px', true);
  eq([b.margin, b.mark.width, b.row, b.inside, b.inner('::before').width], [0, 30, 30, true, '14px'], 'a radio mark of 30px: the row grows to it, the dot is half the mark minus a border');
  b = await box('ui-radio', '--radio-mark-size:12px', true);
  eq([b.margin, b.row, b.inside, (await box('ui-radio', '', true)).row], [4, 20, true, 20], 'a radio mark of 12px: the row stays 20, margin 4; with nothing set the row is the slot');
  b = await box('ui-switch', '--switch-track-height:24px', true);
  eq([b.margin, b.mark.height, b.row, b.inside, (await box('ui-switch', '', true)).row], [0, 24, 24, true, 20], 'a switch track of 24px: the row grows to it; with nothing set the row is the slot');
  b = await box('ui-switch', '--switch-track-width:60px', true);
  eq([b.mark.width, b.inner('::before').translate], [60, '44px'], 'a track of 60px: the on thumb travels 60 - 12 - 2 x 2, so it ends one padding from the far end (58 of 60)');
  b = await box('ui-switch', '--switch-thumb-size:8px', true);
  eq([b.inner('::before').translate, b.inner('').paddingLeft], ['16px', '2px'], 'a thumb of 8px alone (28 - 8 - 2 x 2): the travel follows, the padding stays');
});
