# The site's own address: affine.nonoun.io

Prepared 2026-12-30 (Kim: "Prepare after step 3"). Live since 2026-12-31: steps 1 and 2 were done that day at Kim's word, and Kim agreed to the merge ("Merge when green"). The release is Kim's.

## The order to go live

Seen on 2026-12-31: the new address answers 200 over HTTPS, `http://` and the old address send 301 to it with the path kept. `/sitemap.xml` and the entries' HTML pages answer 404 until the next release, since 0.55.0 does not hold them.

1. **DNS:** in `nonoun.io`'s zone, a CNAME `affine` to `kimgranlund.github.io`.
2. **GitHub:** the repository's Settings, Pages, Custom domain `affine.nonoun.io`; when its check is green, Enforce HTTPS. From here the present release (0.55.0) is served at the new address, and GitHub sends the old one on to it. Every link in it is relative, so it works at either.
3. **Merge** this change. Merged before step 2 it does no harm by itself, but a release made then would name an address that does not answer.
4. **Release:** the next `v<version>` tag puts the new addresses, `robots.txt`, the sitemap and the share picture live, and the packages' `homepage`.
5. **After:** the repository's homepage field, and the sitemap in Google Search Console if wanted.

To go back: clear the custom domain and revert this change; both addresses' pages are the same files.

## What can break

- What a browser kept for the old address (theme, material, window places) does not move: an address is a store of its own.
- A page that fetches the old address from a script meets a redirect to another origin. No page here does; the public chat posts to its own server, which answers both origins (PR 172).
- A link to `#/components/button` keeps its part after the `#` through the redirect: the browser carries it.
- The README files of versions already on npm keep the old address, which redirects.
- The copies on claude.ai and in `artifacts/` keep the old address until they are published again.
