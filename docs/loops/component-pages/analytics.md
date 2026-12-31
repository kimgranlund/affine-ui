# What the public site counts

Built 2026-12-30 (D262), on the change that moves the site to its own address. That address answers since 2026-12-31; the counting starts with the first release that holds this.

## What is sent, and when

Nothing is asked of Google Analytics, and no cookie is set, before a visitor presses "Yes, count visits". After that, on `affine.nonoun.io` alone (Google Fonts is another matter: every load asks it for the typefaces, whatever the answer, as it did before this change):

| Event | When | What it carries |
|---|---|---|
| `page_view` | the site shows another page, or an entry's own page loads | the route as a path (`/components/button`, the same for both), the page's title, the page before it or the referrer, both without a query |
| `code_copy` | a code sample is on the clipboard | `entry`: the route's name, `components/button`; on Home, `home` |
| `packages_open` | a link to the packages is pressed | `where`: `npm` or `github` |
| `theme_copy` | Copy as prompt or Copy JSON in the jig, in the site or on its own page | nothing |

A part of a page, an address the site does not know, a query and typed text are never sent. The jig's own page counts no view and asks nothing; the demos, prototypes and examples count nothing.

Google's library adds to each request, by itself: a random visitor number and a session number (its cookies `_ga` and `_ga_EXQ1CNXK0K`, two years by default), language, screen size, browser and system, and how long the page was in view. It marks a first visit and a session's start, and may send `user_engagement` as a page is left. Google sees the network address, as any server does.

## How a visitor withdraws

Settings, "Count visits". Off stops every open tab at once, removes both cookies and is remembered. A page that had been counting may then make no fetch, beacon or image request to another host until it loads again, because the library holds an event up to five seconds and would still send it. A browser that keeps no answer counts nothing.

A yes after that: in the same page, Settings loads it again and it counts. A yes said in another tab does not reload this one, since that would drop what the reader has set in it (a pick, a tuning in the jig): its switch shows on, its help says "Reload this page to count here again", and it counts after a reload. The jig's own page has no such words. A page that was told no and had never counted holds nothing back, and starts at a yes from any tab.

An answer that goes with no event (a script or the browser's tools empty the storage of that same tab) is noticed at the next page or press counted there, which then stops it and sends nothing.

## The settings behind the login

The code cannot make these. Read back on 2026-12-31 by the session `claude:god`, which set them at Kim's word: enhanced measurement off, Google signals off, granular location and device data off, event data and user data kept 2 months with "Reset on new user activity" on, and `entry` and `where` registered at event scope. Item 1's stream address was not reported. If one is changed, it may send more than the consent text says.

1. **Admin, Data collection and modification, Data streams**, the stream: its address is `https://affine.nonoun.io` and its ID `G-EXQ1CNXK0K`.
2. **The same page, Enhanced measurement: switch it off whole.** It adds `scroll`, `click` (a link's address), `view_search_results` (the words searched for), `form_start` and `form_submit`, `video_*`, `file_download`, and a second `page_view` at each change of the browser's history.
3. **Google signals:** leave it off. The code refuses it too.
4. **Granular location and device data:** off, unless the city and the device's model are wanted.
5. **Data retention:** 2 months for both (Kim, 2026-12-31). The site promises no period.
6. **Custom definitions:** `entry` and `where`, event scoped, or the reports do not show them.

After the release: say yes on the public site, press each control once and look at Realtime. That is a real visit.

## How to switch it all off

Take `import { codeCopied, pageShown } from './consent.js'` and its three calls out of `site/site.js`, and `import './count.js'` out of `jig/kit.js`, and the two calls of `scripts/analytics-check.mjs` out of `scripts/check/site.mjs` and `scripts/site-check.mjs`, then release. The strip, the switch and every request go with them; the cookies already set stay until they expire, so a visitor who said yes keeps them.

## Where it is

`site/analytics.js` holds the list of events and is the only file that speaks to Google Analytics; `site/consent.js` asks, `jig/count.js` is the jig's page. `node scripts/analytics-check.mjs` runs the checks alone, with a stand-in for Google.
