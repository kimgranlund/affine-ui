// Tests of kit/core/media.js (L-079): the A2UI guide's "Media URLs" check, which ui-image runs and later media elements share.
// Each case is held twice: against what mediaUrl returns, and, for a URL it keeps or refuses for the host, against how this browser's own
// URL parser resolves it, so a refusal is shown to be the danger the guide names and not a guess.
import { mediaUrl } from '../core/media.js';
import { eq, test } from './harness.js';

const KEPT = [
  ['https://example.com/a.png', 'https://example.com/a.png'],
  ['http://example.com/a.png', 'http://example.com/a.png'],
  ['HTTPS://Example.com/a.png', 'HTTPS://Example.com/a.png'],
  ['https:\\\\example.com/a.png', 'https:\\\\example.com/a.png'],
  ['data:image/png;base64,iVBORw0KGgo=', 'data:image/png;base64,iVBORw0KGgo='],
  ['DATA:image/svg+xml,%3Csvg/%3E', 'DATA:image/svg+xml,%3Csvg/%3E'],
  ['/img/a.png', '/img/a.png'], ['img/a.png', 'img/a.png'], ['./a.png', './a.png'], ['../a.png', '../a.png'], ['?v=2', '?v=2'], ['#top', '#top'],
  ['photo-of-the-team-at-the-summer-party-in-the-garden.jpg', 'photo-of-the-team-at-the-summer-party-in-the-garden.jpg'],
  ['  https://example.com/a.png \n', 'https://example.com/a.png'],
  ['\u0000\u001fhttps://example.com/a.png\u0007', 'https://example.com/a.png'],
  ['/\tpath', '/\tpath'],
  ['https://user@example.com:8080/a.png', 'https://user@example.com:8080/a.png'], ['https://user:pw@example.com/a.png', 'https://user:pw@example.com/a.png'], ['https://example.com:/a.png', 'https://example.com:/a.png'], ['https://[::1]:8080/a.png', 'https://[::1]:8080/a.png'],
  ['1a:b.png', '1a:b.png'], ['-x:y', '-x:y'],
];
const REFUSED = [
  ['', 'empty'], ['   ', 'white space only'], ['\t\n\r', 'dropped characters only'], ['\u0000', 'a control character only'],
  ['javascript:alert(1)', 'javascript:'], ['JavaScript:alert(1)', 'javascript: in mixed case'], ['  javascript:alert(1)', 'javascript: after white space'],
  ['java\tscript:alert(1)', 'javascript: with a tab inside'], ['java\nscript:alert(1)', 'javascript: with a newline inside'], ['\t'.repeat(500) + 'javascript:alert(1)', 'javascript: after a long run of tabs'],
  ['file:///etc/passwd', 'file:'], ['content://media/1', 'content:'], ['blob:https://example.com/1', 'blob:'], ['ftp://example.com/a.png', 'ftp:'], ['vbscript:x', 'vbscript:'], ['mailto:a@b', 'mailto:'],
  ['https:example.com/a.png', 'https:host, no slashes'], ['https:/example.com', 'https:/host, one slash'], ['https://', 'https:// with no host'], ['https:///a.png', 'https:/// with no host'],
  ['https://?q', 'https:// then a query, no host'], ['https://#f', 'https:// then a fragment, no host'],
  ['ht\ttps://example.com', 'ht\\ttps://host (the guide\'s)'], ['https:\t//example.com', 'a tab between the colon and the slashes'],
  ['//example.com/a.png', '//host'], ['\\\\example.com/a.png', '\\\\host'], ['/\\example.com/a.png', '/\\host'], ['\\/example.com', '\\/host'],
  ['/\t/example.com', '/\\t/host (the guide\'s)'], ['/\n/example.com', '/\\n/host'], ['  //example.com', '//host after white space'],
  ['https://:80/x', 'https://:port, no host'], ['https://@/x', 'https://@, no host'], ['https://user@/x', 'userinfo and no host'], ['https://user@:80/x', 'userinfo, a port and no host'], ['https://user@\t/x', 'userinfo and a host of dropped characters'],
  ['blob://example.com/1', 'blob: with two slashes and a host (only the allow-list refuses it)'], ['file://example.com/a.png', 'file: with two slashes and a host (only the allow-list refuses it)'], ['file:///a.png', 'file:///'],
  [':a.png', 'a colon with no scheme before it'], ['a:b.png', 'a one-letter scheme'],
];

await test('media: mediaUrl keeps http and https with a host, data and relative paths, each trimmed and otherwise as written', async () => {
  for (const [v, want] of KEPT) eq(mediaUrl(v), want, JSON.stringify(v));
});

await test('media: mediaUrl refuses every other scheme, http and https with no // or no host, a relative path to another host, and an empty value', async () => {
  for (const [v, what] of REFUSED) eq(mediaUrl(v), null, what);
  for (const v of [null, undefined, 42, {}, ['https://example.com']]) eq(mediaUrl(v), null, `not a string: ${JSON.stringify(v)}`);
});

await test('media: what it refuses for the host, this browser resolves to another host or to no http host at all', async () => {
  const base = 'https://kit.test/page/';
  for (const v of ['//example.com/a.png', '\\\\example.com/a.png', '/\\example.com/a.png', '/\t/example.com']) eq(new URL(v, base).host, 'example.com', `the browser sends ${JSON.stringify(v)} to another host`);
  eq(new URL('ht\ttps://example.com', base).protocol, 'https:', 'the browser drops the tab in ht\\ttps:, the guide\'s reason to read the scheme with tabs dropped');
  eq(new URL('https:example.com/a.png', base).href, 'https://kit.test/page/example.com/a.png', 'https:host resolves against the page (same scheme), not to the host it names');
  for (const [v] of KEPT.filter(([v]) => !/^\s*(https?|data):/i.test(v.replace(/[\u0000- ]/g, '')))) eq(new URL(mediaUrl(v) ?? '', base).host, 'kit.test', `a kept relative path stays on the page's host: ${JSON.stringify(v)}`);
});

await test('media: a data: URL megabytes long is not read past its scheme', async () => {
  const big = 'data:image/png;base64,' + 'A'.repeat(4_000_000);
  const t0 = performance.now();
  for (let n = 0; n < 200; n++) mediaUrl(big);
  const each = (performance.now() - t0) / 200;
  eq(mediaUrl(big) === big, true, 'kept, the same text');
  eq(each < 0.5, true, `each check is far under a scan of 4 MB (${each.toFixed(3)} ms)`);
  eq(mediaUrl(' ' + big) === big, true, 'trimmed, the same text (=== compares strings by content; that it is a copy is the header\'s claim, not observable)');
  eq(mediaUrl(' ' + big)?.length, big.length, 'of the same length');
});
