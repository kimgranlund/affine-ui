# L-227 result: Locale P1, the locale context and phrases

Status: record.

Built: `kit/core/locale.js` (new): `LocaleContext` (fallback = the defaults `{ phrases: {}, hourCycle: 'locale', weekStart: 1, numbers: 'plain', dates: 'iso' }`), `provideLocale(el, value|signal, until)` (merges over the provider above: phrases language by language and key by key, other fields override), `langOf`, `localeAt`, `phraseAt`, and `phraseIn` (the pure lookup `phrase()` uses). `kit/core/element.js`: `static phrases = {}` merged down the class chain, `phrase(key, params)`, a lazy `locale` getter (a `consume()` owned by the connection, cleared on disconnect). `kit/test/locale-core.test.js`, added to `suite.js` after `context`.

Proof: `locale-core,element,context` green, 571 passes; static 505 passes. Red before: with HEAD's `element.js` the first two tests fail (no `phrase`); with the subtag drop, the `"*"` fallback or the key-by-key merge removed, one test each fails (nested providers for the merge). Seen in Chromium lines; the engines run the same file (the check runs three; I read Chromium's FAIL lines only). A page with no provider: the first test reads the class default under `lang="fr"`, and `localeAt` equals the defaults.

Picks, not confirmed: a declaration is a string or `{ default, plural }` (`plural` names the param, default `count`); table entries are string, plural object or function; an unknown key throws `unknown phrase "<key>"`; no `lang` falls back to `navigator.language`; table tags match case-insensitively; a plural object with no category and no `other` falls through to the next table, then the default; unconnected `phrase()` is a one-time read; `{name}` with no param is left as written.

Left: nothing in the manifest or catalog (P2). `lang` changes after connect are not followed (D130).
