# .github/

How a change reaches main (D226): a pull request, checked by CI, merged by GitHub. No session pushes main.

```
workflows/check.yml        the static check (`npm run check:static`) on every pull request and push to main: the required check `static`
workflows/lane.yml         the lane gate, `scripts/lane-gate.mjs` as main has it, on the pull request's live state: the required check `lane`
workflows/stale.yml        labels a pull request open over 48 hours `stale`; it never closes or merges
workflows/audit.yml        daily, the merged pull requests labelled `audit` on the issue "Daily audit", then `audited` (D232)
workflows/green-tag.yml    tags each `green-<n>` record that reaches main on the commit it names (L-390)
workflows/publish.yml      the npm packages, on Kim's `v<version>` tag (D139); pages.yml the public pages to GitHub Pages (D205, D241)
workflows/chat-proxy.yml   by hand, from main: the public chat's Worker to Cloudflare (`scripts/proxy/README.md`, D253)
rulesets/main.json         main's rules, imported by Kim: a pull request, `static` and `lane`, merge commits only, no force push, no deletion
pull_request_template.md   the `Lane:` line the gate reads
```
