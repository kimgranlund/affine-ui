# Lineage

Status: record of 2026-11-23, waits for the derivations it lists as gaps.

The user's choice of 2026-11-23 (D46 in `docs/decisions.md`): asked whether the programme strand is the chosen lineage, they answered "Yes, the programme". It was proposed on 2026-11-22: which design tradition Affine leans on, read through D27 in `docs/decisions.md`. The codebase is the context, so a tradition is in the system only as a formula, a token or a check; a picture or a name is precedent. The design system is derived mathematically, so each idea taken below is stated as the derivation that expresses it, or as a gap where no derivation exists yet.

## Where it comes from

Affine's sibling kit, massimo-v4 (archived on 2026-11-22; its kit is now in maison-repo, packages/ui-kit), descends from instrumental-modernism (IM), whose heritage is one line: Rams, Müller-Brockmann, Gerstner, Vignelli and Crouwel, with Teenage Engineering as the present-day reference; massimo-v4's design references add Otl Aicher. That heritage holds two strands:

- **The instrument** (Rams, Braun, Teenage Engineering): an interface as hardware, parts raised or recessed under one light. Its values are a light model and materials.
- **The programme** (Gerstner, Müller-Brockmann, Crouwel, Vignelli, Aicher): a design as a set of rules from which every instance follows.

## The choice: the programme

The programme strand is the one whose method is D27's. Gerstner's *Designing Programmes* (1964) argues that a designer writes the rule and the instances follow from it; Affine writes `S = 2F − 8` and every control at every size follows. The instrument strand is massimo's to keep: Affine has no light model and no material, and adding one would add inputs that the programme does not need.

## Each idea, as a derivation

| Idea | Source | Expressed in Affine as | State |
|---|---|---|---|
| The rule, not the instance | Gerstner | Every length a line in F, `a·F + b` with integer a and b, so it is whole at every whole F | Built: `docs/model.md`, "The control" |
| Nesting by one step | Gerstner, Müller-Brockmann | Radius r = F − 6, plus or minus one margin M per level; padding and gap per level | Built: `docs/model.md`, "Radius" and "Levels" |
| Few sizes, held | Vignelli | Six type roles, each a line in F, line height size + (S − F) | Built: `docs/model.md`, "Type" |
| Scale by context, not by hand | Aicher (one identity over many surfaces) | Tiers: text F, F + 2, F + 4, space ×1, ×1.5, ×2 | Built; the multipliers are inputs, not derived; a page's edge never reads the tier (D61) |
| The rule as structure | Crouwel, Müller-Brockmann (ruled rows) | The border B = 1px, the one length that does not scale, and the line role | Built; B is a fixed input by design |
| The grid | Müller-Brockmann, Gerstner's mobile grid | Twelve columns that share the page's width, the gutter a token each placed element pads itself with | Built (`tokens/page/`, D36): the column's width is the one length on a page that is not a line in F |
| The measure | Müller-Brockmann, Vignelli | A text column's width as a multiple of F | Built: `--layout-measure`, 44F (D33) |
| Colour by role | Aicher, the 1977 EPA manual | Thirteen colour roles and the focus ring pointing at steps of a neutral and an accent scale | Built as a choice, not a derivation: the steps are picked from the user's HCT export (D34) |
| Contrast as a quantity | — | Each role pair's APCA Lc, against the thresholds the user set | Built, then removed at the user's word (D62): a page may swap the palette, so `check` holds that roles are used in the manifest's pairs and measures nothing |
| Time | — | `--motion-duration` and `--motion-easing` | Literals, not derived |

## What D27 asks next, in this strand

- **Colour, derived.** Today the scales are inputs, the user's HCT export (D34). Derived, a scale would be a function of a hue, a chroma and the contrast each step must reach against its ground, solved per mode; the Lc thresholds the user chose are already the targets. Not decided: whether to keep Radix as the input or replace it with a derivation.
- **The tier multipliers.** Either derive them (from the ratio of tier text to F, say) or keep them as named inputs with their reason, as D27 allows.
- **Motion.** A duration that follows the distance a part moves, or a named input with its reason.
- **A check.** Nothing yet fails on a value that is neither derived nor a named input.

## What a page looks like, as a consequence

These follow from the derivations, not from a mood: flat, since there is no light model; structure by the 1px rule before boxes, since B is the one fixed length; figures in the mono face with tabular numerals, since they line up on a column the grid derives; one accent, since colour is by role. The demo can read as a standards manual: each component its rule, then its specimens at every F.

## Sources and caveats

- massimo-v4's design references are saved Pinterest pins: titles and makers come from pin names, unverified, and the images are not licensed. Under D27 they are precedent only; none is copied here.
- Book titles and years are from memory, not checked against a library record.
- The heritage line is IM's README and skill, read on 2026-11-22.
