# local-site: the result

Status: record.

The user, 2026-11-23: "Lets build a local site (root of dev server)".

**Changed.**
- `scripts/serve.mjs`: `GET /` answers with the site, generated from the source at each request by a child process that calls `siteHtml()` (the function the build calls). It was a redirect to `/demo/`. A child process, because the server has the manifests cached from its first import; a reload must show an edit. A build failure answers 500 with the error's text. `npm run serve` prints the three addresses.
- `scripts/check.mjs`: "serve: the root answers with the site, generated from the source" compares `GET /` with `site/dist/site.html`.
- The root `CLAUDE.md`, `site/CLAUDE.md` and `scripts/CLAUDE.md` name the new address.

**Proof.** The line passes; with one space appended to the root's answer it fails with "GET / differs from site/dist/site.html". `siteHtml()` takes about 0.15 s.

**Picks, not confirmed.** The site keeps its hash routes (`/#/components/select`), so the one file still works when published; path routes (`/components/select`) were not built. `/demo/` and `/jig/dist/jig.html` keep their addresses. The built file stays at `/site/dist/site.html`.

**Not done.** No file watcher and no automatic reload: a person reloads. The jig inside "Tune" is the built jig, not live.
