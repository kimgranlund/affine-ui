# L-133: result

Status: record.

Built: `package.json` and `package-lock.json` at 0.37.0; a news entry in `site/news.mjs` naming every breaking change since 0.36.0 with its layer (L-099, L-100, L-101, L-107, L-108, L-110, L-114, L-117, L-118, L-126, L-127, L-129) and what is new (L-091, L-097, L-115, L-116); its source line in the file's header; D93.

Breaks for a page: the removed properties listed in the entry (five paint roles, four small-button lengths, three index-card properties), none aliased; the geometry of end cells, surface corners, list rows and carets; a sortable heading without a button is refused; closed panels are not drawn before the script.

Picks, not confirmed: 0.37.0, a minor step as every bump before it; the entry's grouping and wording.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **In the 0.37.0 news (L-133), breaking:** the four `--button-sm-*` lengths gone (L-114); a page's `--button-shadow` no longer reaches a primary button under a lit material (L-118); a sortable heading without a button is an error (L-126); the carets' default sizes (L-117); `--row-radius` from a list (L-108).
