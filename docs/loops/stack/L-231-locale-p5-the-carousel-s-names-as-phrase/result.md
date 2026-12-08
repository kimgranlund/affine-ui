# L-231 result: Locale P5, the carousel's names as phrases

Status: record.

Built: `static phrases` on `UICarousel` (`carouselRole`, `slideRole`, `slideLabel` "Slide {n}", `previousSlide`, `nextSlide`, `slidePicker`), the manifest's `phrases` and `consumes: ["LocaleContext"]`, effects that write each name from `this.phrase()` so a provider change renames them, and `items()` labels from `slideLabel`.

Tests (`kit/test/carousel.test.js`): English with no provider under `lang="fr"` (green before and after, holds today's text); a French table, a live change and a return to English, an author's slide label and role description and prev part kept, `items()` and `setValue` by the translated label. The second is red in three engines on the old text (source with the phrase reads put back to English), green now. `--only carousel` 672 passes, `--static` 510 passes.

Picks, not confirmed:
- The created parts no longer carry `aria-label` in `static parts`; an effect writes it, only on a part with `data-created`, and only while the attribute is absent or still what the kit wrote (a page's own name over it stays).
- A slide's `aria-roledescription` is tracked as the label is: the kit rewrites only the exact text it wrote.
- The manifest's phrases carry no `note`: the catalog emits a phrase's note, and a static check line refuses it (see Left).

Left: `catalogFrom` (`scripts/lib.mjs`) emits `phrases[].note` and `phraseKeys[].note` while the check's "no notes" line refuses them, so any manifest with a phrase note turns the static check red; out of this layer's scope. A `lang` change after connect is not followed (D130).
