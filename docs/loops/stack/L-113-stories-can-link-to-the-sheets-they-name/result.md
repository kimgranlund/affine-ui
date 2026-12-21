# L-113: Stories can link to the sheets they name

Status: record.

## Built

- A story block `{ link: { to, text, then } }` (`site/pages.mjs`, `storyBody`): a paragraph with a link to a site route (`#<to>`), its words, then an optional sentence. Listed in `site/stories/every-length.mjs`'s header and in `site/CLAUDE.md`.
- `scripts/site-check.mjs`: a story's `to` must be a route and `text` non-empty (fixture with two bad links); a story page's `#/` links equal its link blocks, in order (`story links`; a mutation swaps one address).
- The Nesting story uses one: `ui-card` after the traced example.

## Picks, not confirmed

- The block's name and shape (`link`, one link a paragraph, `text` required, not derived from the target's title).
- The nesting link's wording and place.

## Left

- Prose inside a `p` block cannot hold a link; one link block is one paragraph.
- No browser line looks at the link's colour on a story page (the content-link line covers sheets' links already).
