import { settled } from '../core/signals.js';
import { eq, test, mount, data, px, iconSizes, r2, form, drive, mid } from './harness.js';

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

// A link in the label is the page's own link: a tab stop after the switch, followed by a click or Enter (which toggles a switch from the switch itself), and the switch neither toggles nor looks as if it would.
await test('ui-switch: a link in its label is a tab stop after the switch; a trusted click or Enter follows it, Space leaves the switch alone, and a disabled switch still lets it be clicked', async () => {
  const f = await form('<button type="button" id="switch-link-before">before</button><ui-switch name="terms" id="box">I agree to the <a href="#switch-link-terms" id="ln">terms</a></ui-switch>');
  const box = f.querySelector('#box'), ln = f.querySelector('#ln'), start = location.href;
  let changes = 0; f.addEventListener('change', () => changes++);
  try {
    const tab = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Firefox/.test(navigator.userAgent) ? 'Alt+Tab' : 'Tab'; // Safari's default on macOS: plain Tab skips links, Option+Tab reaches them
    f.querySelector('#switch-link-before').focus();
    await drive([{ press: tab }]);
    const first = document.activeElement?.id;
    await drive([{ press: tab }]);
    eq([first, document.activeElement?.id], ['box', 'ln'], 'Tab reaches the switch, then the link in its label');
    await drive([{ press: 'Enter' }]); await settled();
    eq([location.hash, box.checked, changes], ['#switch-link-terms', false, 0], 'Enter on the link follows it and does not toggle');
    history.replaceState(null, '', start);
    ln.focus(); await drive([{ press: ' ' }]); await settled();
    eq([box.checked, changes], [false, 0], 'Space on the link does not toggle the switch');
    await drive([{ click: mid(ln) }]); await settled();
    eq([location.hash, box.checked, changes], ['#switch-link-terms', false, 0], 'a click on the link follows it and does not toggle');
    history.replaceState(null, '', start);
    box.focus(); await drive([{ press: ' ' }]); await settled();
    eq([box.checked, changes], [true, 1], 'Space on the switch still toggles it');
    await drive([{ press: 'Enter' }]); await settled();
    eq([box.checked, changes], [false, 2], 'Enter on the switch itself toggles it');
    box.disabled = true; await settled();
    await drive([{ click: mid(ln) }]); await settled();
    eq([location.hash, box.checked, changes], ['#switch-link-terms', false, 2], 'disabled, the switch takes no click but the link in it is still followed by one');
  } finally { history.replaceState(null, '', start); }
});

await test('ui-switch: under the pointer or held on a link in its label the track keeps its rest ground; on the label text it takes the hover and press grounds', async () => {
  const f = await form('<ui-switch name="terms" id="box">I agree to the <a href="#switch-link-look" id="ln">terms</a></ui-switch><ui-switch name="on" id="on" checked>Keep <a href="#switch-link-look2" id="ln2">this</a></ui-switch>');
  const hear = (e) => e.preventDefault();
  document.addEventListener('click', hear);
  try {
    // The track's ground moves over --motion-duration: read it at rest.
    const ground = async (id) => { const el = f.querySelector(`#${id} > [data-part="track"]`); await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))); return getComputedStyle(el).backgroundColor; };
    await drive([{ move: [0, 0] }]); await settled();
    const rest = [await ground('box'), await ground('on')];
    const text = (id) => { const b = f.querySelector(`#${id} > [data-part="track"]`).getBoundingClientRect(); return [Math.round(b.right + 4), Math.round(b.top + b.height / 2)]; };
    const looks = {};
    for (const [id, link] of [['box', 'ln'], ['on', 'ln2']]) {
      await drive([{ move: mid(f.querySelector(`#${link}`)) }]); await settled();
      const overLink = await ground(id);
      await drive([{ down: mid(f.querySelector(`#${link}`)) }]); await settled();
      const heldLink = await ground(id);
      await drive([{ release: true }, { move: text(id) }]); await settled();
      const overText = await ground(id);
      await drive([{ move: [0, 0] }]); await settled();
      looks[id] = [overLink, heldLink, overText !== await ground(id)];
    }
    eq(looks, { box: [rest[0], rest[0], true], on: [rest[1], rest[1], true] }, 'on the link the track is at rest, unchecked and checked; on the text it changes');
  } finally { document.removeEventListener('click', hear); await drive([{ move: [0, 0] }]); }
});

// The rule that lets a disabled control's link be clicked must hold on a touch screen too, where no (hover: hover) rule applies.
await test('a link in the label of a disabled ui-switch or ui-checkbox takes a click where nothing can hover', async () => {
  const f = await form('<ui-switch name="a" disabled>Use <a href="#switch-link-a" id="a">this</a></ui-switch><ui-checkbox name="b" disabled>Agree to <a href="#switch-link-b" id="b">that</a></ui-checkbox>');
  const start = location.href, off = [];
  const walk = (rules) => { for (const r of rules) { if (r instanceof CSSMediaRule && /hover:\s*hover/.test(r.media.mediaText)) off.push([r.media, r.media.mediaText]); else if (r.cssRules) walk(r.cssRules); } };
  for (const sheet of document.styleSheets) if (/\/(switch|checkbox|toggle)\.css/.test(sheet.href ?? '')) walk(sheet.cssRules);
  try {
    eq(off.length, 2, 'the switch and the checkbox each have one block of hover rules to turn off');
    for (const [media] of off) media.mediaText = 'not all';
    const got = [];
    for (const id of ['a', 'b']) { history.replaceState(null, '', start); await drive([{ click: mid(f.querySelector(`#${id}`)) }]); await settled(); got.push(location.hash); }
    eq(got, ['#switch-link-a', '#switch-link-b'], 'each link is followed');
  } finally { for (const [media, text] of off) media.mediaText = text; history.replaceState(null, '', start); }
});
