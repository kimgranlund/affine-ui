# L-501: a dropped connection in the compose pages' route

**The flake** (PR 34): in one batch `scripts/check/compose-pages.mjs:195` ended the whole check with `route.fetch: read ECONNRESET`; the rerun was green.

**The cause.** The fixtures that rewrite a served file (`over`) answer the route with `await r.fetch()` inside the handler. A local socket the check server drops under the full run's load rejects that fetch, and a throw inside a Playwright route handler is unhandled, so the process ended instead of failing a line.

**The fix.** `rewrite(route, f, errs)`: the fetch is tried up to three times; one that stays dropped aborts the request and is a fault of that page in `errs` (so the fixture's line fails, naming the path). Both copies of the handler (`draw` and `apiRun`) use it.

**Red first.** `scripts/test/compose-route.test.mjs`, three Node tests run by check's compose section: on the old handler two failed (a drop once was not fetched again; a lasting drop threw). Mutations: no retry, two red; no abort, one red.
