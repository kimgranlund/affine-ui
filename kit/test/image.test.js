// Tests of ui-image (kit/components/image, L-079): A2UI's Image, a picture from a checked URL in a box of one of six sizes.
// Every expected length is a probe of its token, not a literal.
import '../components/image/image.define.js';
import { eq, test, mount, wait } from './harness.js';

const token = (at, value) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:${value}`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (el) => { const r = el.getBoundingClientRect(); return [r.width, r.height]; };
const partOf = (el) => el.querySelector(':scope > [data-part="image"]');
// A picture 4000 by 10 with no network: its own size must never set a box.
const wide = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4000' height='10'%3E%3Crect width='4000' height='10' fill='teal'/%3E%3C/svg%3E";
const pic = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='30'%3E%3Crect width='40' height='30' fill='teal'/%3E%3C/svg%3E";
const VARIANTS = ['icon', 'avatar', 'small-feature', 'medium-feature', 'large-feature', 'header'];

await test('ui-image geometry at 10, 14 and 22px: each variant\'s box is its line in F, whatever the picture\'s own size, and the picture fills it', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:2000px">${VARIANTS.map((v) => `<div><ui-image variant="${v}" src="${wide}" alt=""></ui-image></div>`).join('')}<div style="width:50px"><ui-image src="${wide}" alt=""></ui-image></div></div>`);
    const [icon, avatar, small, medium, large, header, narrow] = [...wrap.children].map((d) => d.firstElementChild);
    await Promise.all([icon, avatar, small, medium, large, header, narrow].map((e) => e.settled));
    const H = token(wrap, 'var(--control-height)'), S = token(wrap, 'var(--control-slot)'), U = 2 * H + S, R = token(wrap, 'var(--radius-control)');
    near(S, token(wrap, 'var(--control-icon-lg)'), `${f}px: the large icon is the slot`);
    eq(box(icon).map((n) => +n.toFixed(2)), [S, S].map((n) => +n.toFixed(2)), `${f}px: an icon is one slot square`);
    near(box(avatar)[0], H, `${f}px: an avatar is one control wide`); near(box(avatar)[1], H, `${f}px: and tall`);
    near(box(small)[0], U, `${f}px: a small feature is one unit (2H + S) wide`); near(box(small)[1], U, `${f}px: and tall`);
    near(box(medium)[0], 3 * U, `${f}px: a medium feature grows to three units`); near(box(medium)[1], 2 * U, `${f}px: and is two units tall`);
    near(box(narrow)[0], 50, `${f}px: in a narrower container it is as wide as the container`); near(box(narrow)[1], 2 * U, `${f}px: and still two units tall`);
    near(box(large)[0], 2000, `${f}px: a large feature is as wide as its container`); near(box(large)[1], 4 * U, `${f}px: and four units tall`);
    near(box(header)[0], 2000, `${f}px: a header is as wide as its container`); near(box(header)[1], 2 * U, `${f}px: and two units tall`);
    for (const el of [icon, avatar, small, medium, large, header]) eq(box(partOf(el)).map((n) => +n.toFixed(2)), box(el).map((n) => +n.toFixed(2)), `${f}px: the ${el.getAttribute('variant')} picture fills its box`);
    eq([icon, avatar, small, medium, large, header].map((e) => getComputedStyle(e).display), ['inline-block', 'inline-block', 'inline-block', 'block', 'block', 'block'], `${f}px: the three squares sit in a line, the rest are blocks`);
    near(parseFloat(getComputedStyle(medium).borderTopLeftRadius), R, `${f}px: a feature's corners are the control radius`);
    near(parseFloat(getComputedStyle(small).borderTopLeftRadius), R, `${f}px: a small feature's too`);
    near(parseFloat(getComputedStyle(large).borderTopLeftRadius), R, `${f}px: a large feature's too`);
    eq([getComputedStyle(avatar).borderTopLeftRadius, getComputedStyle(icon).borderTopLeftRadius, getComputedStyle(header).borderTopLeftRadius], ['50%', '0px', '0px'], `${f}px: an avatar is a circle; an icon and a header are square`);
  }
});

await test('ui-image: a URL the check keeps is the picture\'s src, trimmed; a refused one leaves no src, hides the picture and marks the element refused; its box stays', async () => {
  const el = await mount(`<ui-image src="  ${pic}  " alt="A teal field"></ui-image>`);
  await el.settled;
  const img = partOf(el);
  eq([img?.localName, img?.hasAttribute('data-created'), img === el.lastElementChild, el.children.length], ['img', true, true, 1], 'it creates one img part at its end');
  eq([img.getAttribute('src'), img.hidden, el.matches(':state(refused)')], [pic, false, false], 'kept: the trimmed URL, drawn');
  const kept = box(el);
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'https:example.com/a.png', '//example.com/a.png', '/\t/example.com', 'ht\ttps://example.com', '   ']) {
    el.setAttribute('src', bad);
    await el.settled;
    eq([img.hasAttribute('src'), img.hidden, getComputedStyle(img).display, el.matches(':state(refused)')], [false, true, 'none', true], `refused: ${JSON.stringify(bad)}`);
    eq(box(el), kept, `its box stays: ${JSON.stringify(bad)}`);
  }
  el.src = '/kit/test/none.png';
  await el.settled;
  eq([img.getAttribute('src'), img.hidden, el.matches(':state(refused)')], ['/kit/test/none.png', false, false], 'a relative path is kept, by property too');
  el.removeAttribute('src');
  await el.settled;
  eq([img.hasAttribute('src'), el.matches(':state(refused)')], [false, true], 'no src: refused');
  const bare = await mount('<ui-image alt=""></ui-image>');
  await bare.settled;
  eq([partOf(bare).hasAttribute('src'), partOf(bare).hidden, bare.matches(':state(refused)')], [false, true, true], 'mounted with none: refused from the start');
  eq(box(bare)[1] > 0, true, 'and its box is drawn, empty');
});

await test('ui-image: a refused URL is never requested', async () => {
  // Two of the guide's forms that the browser resolves to this very server (a 404 there is still a request, and a resource entry), so a check left out would show.
  const n = Date.now();
  // The resource timing buffer holds 250 entries by default and the suite's earlier tests fill it, so the kept request would not be listed.
  performance.clearResourceTimings(); performance.setResourceTimingBufferSize(2000);
  const el = await mount(`<ui-image src="//${location.host}/kit/test/refused-a-${n}.png" alt="x"></ui-image><ui-image src="/&#9;/${location.host}/kit/test/refused-b-${n}.png" alt="x"></ui-image><ui-image src="/kit/test/kept-${n}.png" alt="x"></ui-image>`);
  const all = [...el.parentElement.children];
  await Promise.all(all.map((e) => e.settled));
  eq(await (async () => { for (let t = 0; t < 100; t++) { if (performance.getEntriesByType('resource').some((e) => e.name.includes(`kept-${n}`))) return true; await wait(30); } return false; })(), true, 'the kept relative path was requested (the probe can see a request)');
  eq(performance.getEntriesByType('resource').filter((e) => e.name.includes(`refused-`) && e.name.includes(String(n))).map((e) => e.name), [], 'no request was made for either refused one');
  eq(all.map((e) => partOf(e).hasAttribute('src')), [false, false, true], 'and neither refused picture has a src');
});

await test('ui-image: alt is copied as written; alt="" is kept empty (decorative); no alt attribute leaves the picture with none', async () => {
  const el = await mount(`<ui-image src="${pic}" alt="A teal field"></ui-image>`);
  await el.settled;
  const img = partOf(el);
  eq(img.getAttribute('alt'), 'A teal field', 'its text');
  el.setAttribute('alt', '');
  await el.settled;
  eq(img.getAttribute('alt'), '', 'alt="": decorative, kept as an empty alt, not dropped');
  el.removeAttribute('alt');
  await el.settled;
  eq(img.hasAttribute('alt'), false, 'removed: the picture has no alt');
  el.setAttribute('alt', '');
  await el.settled;
  eq(img.getAttribute('alt'), '', 'written empty again from none: the empty alt is back (the prop did not change)');
  el.alt = 'Changed by property';
  await el.settled;
  eq([img.getAttribute('alt'), el.getAttribute('alt')], ['Changed by property', 'Changed by property'], 'a property write reaches the picture');
  const none = await mount(`<ui-image src="${pic}"></ui-image>`);
  await none.settled;
  eq(partOf(none).hasAttribute('alt'), false, 'mounted with none: none');
  const empty = await mount(`<ui-image src="${pic}" alt=""></ui-image>`);
  await empty.settled;
  eq(partOf(empty).getAttribute('alt'), '', 'mounted with alt="": an empty alt');
});

await test('ui-image: fit is object-fit; auto is fill, and cover for an avatar and a header; a written fit wins over the variant', async () => {
  const of = (el) => getComputedStyle(partOf(el)).objectFit;
  const el = await mount(`<ui-image src="${pic}" alt=""></ui-image>`);
  await el.settled;
  eq(of(el), 'fill', 'auto on a medium feature: fill');
  for (const v of ['avatar', 'header']) { el.variant = v; await el.settled; eq(of(el), 'cover', `auto on ${v}: cover`); }
  for (const v of ['icon', 'small-feature', 'large-feature']) { el.variant = v; await el.settled; eq(of(el), 'fill', `auto on ${v}: fill`); }
  el.variant = 'header';
  for (const f of ['fill', 'contain', 'cover', 'none', 'scale-down']) { el.fit = f; await el.settled; eq([of(el), el.getAttribute('fit')], [f, f], `fit ${f} on a header, by property`); }
  el.fit = 'auto';
  await el.settled;
  eq([of(el), el.hasAttribute('fit')], ['cover', false], 'back to auto by property: the header crops again');
  el.setAttribute('fit', 'scaleDown');
  await el.settled;
  eq([el.fit, of(el)], ['auto', 'cover'], 'A2UI\'s scaleDown is not a value: it reads as auto');
});

await test('ui-image: hidden hides it and its picture; reconnected it keeps its one picture', async () => {
  const wrap = await mount(`<div><ui-image src="${pic}" alt="" hidden></ui-image></div>`);
  const el = wrap.firstElementChild;
  await el.settled;
  eq([getComputedStyle(el).display, box(el)], ['none', [0, 0]], 'hidden: no box');
  el.hidden = false;
  eq(getComputedStyle(el).display, 'block', 'shown again');
  wrap.append(el);
  await el.settled;
  eq([el.querySelectorAll('img').length, partOf(el).getAttribute('src')], [1, pic], 'moved: still one picture with its src');
});
