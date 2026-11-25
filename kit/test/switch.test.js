import { eq, test, mount, data, px, iconSizes, r2 } from './harness.js';

await test('ui-switch: the track and its thumb change state over the motion tokens: 0.12s, ease', async () => {
  const sw = await mount('<ui-switch>Public</ui-switch>');
  const track = sw.querySelector('[data-part="track"]');
  const read = (style) => [style.transitionDuration, style.transitionTimingFunction];
  eq([read(getComputedStyle(track)), read(getComputedStyle(track, '::before'))], [['0.12s', 'ease'], ['0.12s', 'ease']], 'the track and its thumb');
  // Derived from its own properties, at F = 14 (slot 20; the default mark md, 17; track 2 × 17 − 4 = 30, thumb 13, padding 2): one size set moves the rest.
  const box = async (tag, style, on) => {
    const root = await mount(`<div class="scope" style="font-size:14px"><${tag} ${on ? 'checked' : ''} style="${style}">x</${tag.split(' ')[0]}></div>`);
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
  eq([b.mark.width, b.inner('::before').translate], [60, '43px'], 'a track of 60px: the on thumb travels 60 - 13 - 2 x 2, so it ends one padding from the far end (58 of 60)');
  // At sm and lg the row keeps the same rule through each size's own properties.
  for (const [tag, z, prop] of [['ui-checkbox', 'sm', '--checkbox-sm-mark-size'], ['ui-checkbox', 'lg', '--checkbox-lg-mark-size'], ['ui-radio', 'sm', '--radio-sm-mark-size'], ['ui-radio', 'lg', '--radio-lg-mark-size'], ['ui-switch', 'sm', '--switch-sm-track-height'], ['ui-switch', 'lg', '--switch-lg-track-height']]) {
    b = await box(`${tag} size="${z}"`, `${prop}:30px`, true);
    eq([b.margin, b.mark.height, b.row, b.inside], [0, 30, 30, true], `${tag} size=${z}, ${prop} of 30px: the row grows to it, no margin`);
  }
  b = await box('ui-switch', '--switch-thumb-size:8px', true);
  eq([b.inner('::before').translate, b.inner('').paddingLeft], ['18px', '2px'], 'a thumb of 8px alone (30 - 8 - 2 x 2): the travel follows, the padding stays');
});

await test('ui-switch: size sm, md and lg: the track is one icon size tall, 2 marks − 4 borders wide, the thumb a mark − 4 borders, at 10, 14 and 22px; md, the button\'s md icon, is what no attribute gives', async () => {
  for (const F of [10, 14, 22]) {
    const icon = await iconSizes(F);
    const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-switch size="sm" checked aria-label="x"></ui-switch><ui-switch checked aria-label="x"></ui-switch><ui-switch size="md" checked aria-label="x"></ui-switch><ui-switch size="lg" checked aria-label="x"></ui-switch></div>`);
    const got = [...row.children].map((el) => {
      const track = el.querySelector('[data-part="track"]'), r = track.getBoundingClientRect(), thumb = getComputedStyle(track, '::before');
      return [r2(r.width), r2(r.height), r2(parseFloat(thumb.width)), r2(parseFloat(thumb.translate)), px(track, 'marginTop'), r2(el.getBoundingClientRect().height)];
    });
    const want = (m) => [2 * m - 4, m, m - 4, r2(2 * m - 4 - (m - 4) - 4), r2((icon.slot - m) / 2), icon.slot];
    eq(got, [want(icon.sm), want(icon.md), want(icon.md), want(icon.lg)], `${F}px: track width and height, thumb, on travel, margin and row, for sm, none, md and lg`);
  }
});

await test('ui-switch: the knob is white, on and off, in light and in dark', async () => {
  const got = [];
  for (const scheme of ['light', 'dark']) {
    const row = await mount(`<div data-theme="${scheme}" style="color-scheme:${scheme}"><ui-switch aria-label="a"></ui-switch><ui-switch checked aria-label="b"></ui-switch></div>`);
    for (const sw of row.children) got.push(getComputedStyle(sw.querySelector('[data-part="track"]'), '::before').backgroundColor);
  }
  eq(got, Array(4).fill('rgb(255, 255, 255)'), 'off and on, light then dark');
});
