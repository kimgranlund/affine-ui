// @ts-check
/**
 * media.js: the one check a media element runs on a URL before it hands it to the browser (A2UI v1.0, "Media URLs";
 * ui-image now, a video or an audio player later). It imports nothing.
 *
 *   mediaUrl(value) → string | null
 *     The URL to load, or null to draw nothing. Never throws, never raises an error for a refused URL.
 *     1. Trims leading and trailing white space and C0 control characters (U+0000 to U+0020, as the URL parser trims).
 *        An empty result, or a value that is not a string, is null.
 *     2. Reads the start of what is left with tab, newline and carriage return dropped, as the browser's URL parser drops
 *        them: a scheme is an ASCII letter, then letters, digits, "+", "-" or "." up to a ":".
 *        - http: and https: are kept only when written with two slashes ("/" or "\", which the browser reads alike) and a
 *          non-empty host, found after any userinfo before "@" and before any ":port": https://host/…, https://user@host:8080/x yes;
 *          https:host, https:/host, https://, https:///x, https://:80/x and https://@/x no.
 *        - data: is kept.
 *        - Any other scheme is null: javascript:, file:, blob:, ftp:, content:, and a scheme hidden by a dropped character
 *          (java\tscript:; ht\ttps://host reads as the scheme https only once its tab is dropped, as the guide says, and is
 *          refused by step 3).
 *        - With no scheme it is a relative path, kept unless it starts with two slashes ("/" or "\"): //host, \\host,
 *          /\host and /\t/host point at another host.
 *     3. Strict on the characters the parser drops: a tab, newline or carriage return inside the scheme or the slashes after
 *        it makes the URL null, so the scheme the check reads is the one an author or agent can see.
 *     The value returned is the trimmed text, otherwise unchanged (the browser drops the tabs and newlines itself).
 *     Cheap: it reads the trim's ends, the scheme (up to the first character no scheme holds) and the few characters after it,
 *     so the data of a data: URL megabytes long is not read; only the trim's slice copies it, and only when there was something to trim.
 */

/** Tab, newline, carriage return: dropped anywhere by the URL parser. @param {number} c */
const dropped = (c) => c === 9 || c === 10 || c === 13;
/** @param {number} c */
const letter = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
/** @param {number} c */
const schemeChar = (c) => letter(c) || (c >= 48 && c <= 57) || c === 43 || c === 45 || c === 46;
/** "/" or "\". @param {number} c */
const slash = (c) => c === 47 || c === 92;
const KEEP = new Set(['http', 'https', 'data']);

/** @param {unknown} value @returns {string | null} */
export function mediaUrl(value) {
  if (typeof value !== 'string') return null;
  let start = 0, end = value.length;
  while (start < end && value.charCodeAt(start) <= 32) start++;
  while (end > start && value.charCodeAt(end - 1) <= 32) end--;
  if (start === end) return null;
  const kept = start === 0 && end === value.length ? value : value.slice(start, end);

  // The scheme, if there is one: scheme characters up to a ":", noting whether a dropped character sat among them. The scan stops at
  // the first character no scheme holds ("/", "?", "#", a space…), so it reads the scheme of a data: URL and never its data.
  let i = start, scheme = '', hidden = false, colon = false;
  for (; i < end; i++) {
    const c = value.charCodeAt(i);
    if (dropped(c)) { hidden = true; continue; }
    if (c === 58) { colon = true; break; } // ":"
    if (!(scheme ? schemeChar(c) : letter(c))) break;
    scheme += String.fromCharCode(c);
  }
  if (!colon) {
    // No scheme: a relative path, refused when it starts with two slashes, tabs and newlines dropped.
    let n = 0;
    for (let k = start; k < end && n < 2; k++) {
      const c = value.charCodeAt(k);
      if (dropped(c)) continue;
      if (!slash(c)) break;
      n++;
    }
    return n === 2 ? null : kept;
  }
  if (!scheme) return null; // ":" first: no letter before it
  const name = scheme.toLowerCase();
  if (hidden || !KEEP.has(name)) return null;
  if (name === 'data') return kept;
  // http and https: two slashes, then a host's first character, none of them a dropped character.
  let k = i + 1;
  for (let n = 0; n < 2; n++, k++) if (k >= end || !slash(value.charCodeAt(k))) return null;
  // The authority runs to the first "/", "\\", "?" or "#", dropped characters left out; its host is what follows the last "@" (userinfo
  // before it) up to a ":" (the port), or a bracketed address whole. An empty host is refused: https://:80/x, https://@/x, https://user@/x.
  let host = '', afterAt = true;
  for (let m = k; m < end; m++) {
    const c = value.charCodeAt(m);
    if (dropped(c)) continue;
    if (slash(c) || c === 63 || c === 35) break;
    if (c === 64) { host = ''; afterAt = true; continue; } // "@": what came before was userinfo
    if (afterAt) { if (c === 58 && host !== '[' && !host.startsWith('[')) afterAt = false; else host += String.fromCharCode(c); }
  }
  if (!host) return null;
  return kept;
}
