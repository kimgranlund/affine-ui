# L-468: Compose's export takes its file addresses from the world when the world names them (world.files: tokens(theme), href(path)), so an installed @affine-ui/compose can write a page of CDN addresses; the repo's world names none and keeps the repo paths under base (D224, step 1)

Status: record.

Asked, in these words: "Kim chose 'Publish @affine-ui/compose' on the card (D224)"

Scope: `compose/reads.js`, `compose/test/kernel.test.mjs`.
