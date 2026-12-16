# L-450: The icons under a strict CSP (issue #1, steps 4 and 5): in three engines, the icons README page draws user at sm, md and lg from @affine-ui/icons with connect-src 'self', the default source draws nothing there, an unknown name asks once; the built icon.js keeps a runtime import of an identifier

Status: record.

Asked, in these words: "Review and Build all Issues"

Scope: `scripts/check/icon-csp.mjs`, `scripts/check/browser.mjs`, `scripts/check/packages.mjs`, `scripts/check/package-rules.mjs`.
