# The model

One input: the font size **F** of a scope, in px. Every length is a line in F, `a·F + b`. Nothing is rounded: the constants are chosen so lengths are whole pixels at every whole F.

## The control

| Symbol | Meaning | Line at the defaults |
|---|---|---|
| S | Slot: the content box of a control. An icon box is S square. | 2F − 8 |
| M | Margin: outer edge to slot. Never under the border. | F − 9 |
| B | Border. Fixed: it does not scale. | 1 |
| I | Inset: the padding inside the border, M − B. | F − 10 |
| H | Control height, S + 2M. | 4F − 26 |
| G | Gutter between parts inside a control. | F − 9 |

| F | H | S | I | B |
|---|---|---|---|---|
| 10 | 14 | 12 | 0 | 1 |
| 12 | 22 | 16 | 2 | 1 |
| 14 | 30 | 20 | 4 | 1 |
| 16 | 38 | 24 | 6 | 1 |
| 18 | 46 | 28 | 8 | 1 |
| 22 | 62 | 36 | 12 | 1 |

- **Range:** 10px to 22px text. 10px is the zero point, where I = 0. Below it M is held at B and the scale goes flat.
- **Edges:** an icon box sits M from the outer edge; text sits 2M (the text edge). Text after a leading icon starts at M + S + G.
- **Icons:** sm = F, md = F + ½(S − F), lg = S.
- **Slopes 1, 2, 4:** I, S and H grow 1, 2 and 4px per px of text, so text : slot : height tends to 1 : 2 : 4.

## Radius

Control radius r = F − 6, capped at a pill. Each level out adds one margin, each level in removes one:
nested r − M (3px, constant) · control r · card r + M · dialog r + 2M. At 14px: 3, 8, 13, 18.

## Levels

| Level | Example | Padding | Gap between children | At 14px |
|---|---|---|---|---|
| 0 Control | button, input | M | G inside; row gap 2M between controls, at least 4px | 5, 5, 10 |
| 1 Field | control + help | — | field gap, M | 5 |
| 2 Group | fields together | — | group gap, H/2 | 15 |
| 3 Surface | card | S | S | 20 |
| 3 Dialog | dialog | H | S | 30 |
| 4 Region | sidebar | S | S | 20 |
| 5 Page | content area | H | H | 30 |

An app shell is flush: the sidebar and the content area touch. Spacing never shrinks going outward.

## Type

Six roles. Line height is the size plus one leading, S − F.

| Role | md line | At 14px: sm, md, lg |
|---|---|---|
| Label | F − 2 | 10, 12, 14 |
| Body | F | 12, 14, 16 |
| Title | F + 2 | 14, 16, 18 |
| Sub-heading | 2F − 10 | 16, 18, 22 |
| Heading | 2F − 8 | 18, 20, 24 |
| Display | tier × (4F − 26) | 22, 30, 38 |

- sm and lg are the whole scale read at text 2px smaller and larger, so roles keep their order in every column.
- From Title up, a role is at least 2px above the one below (Display 4px). This only acts under 14px text.
- No text is set under 9px.

## Tiers

| Tier | Text | Space multiplier | Page margin | Card padding | Control | Display md |
|---|---|---|---|---|---|---|
| Product | F | ×1 | 30 | 20 | 30 | 30 |
| Content | F + 2 | ×1.5 | 57 | 24 | 38 | 57 |
| Brand | F + 4 | ×2 | 92 | 28 | 46 | 92 |

(Values at F = 14.) The multiplier applies in full at the page and between sections, by half inside a surface (never under 1), and not at all inside a group or a control. Display is the one type role it multiplies.

## Working with lines

- **Whole pixels:** a token is whole at every whole F exactly when a and b are integers.
- **Inequalities:** a rule comparing two lines holds across a range when it holds at both ends. A floor or cap adds the size where it starts.
- **Crossings:** two lines meet at (b₂ − b₁) / (a₁ − a₂). Use it to state thresholds exactly.
- **Hitting a target:** at a fixed F each token is linear in each constant, so "make H 32 at 14px" has one exact answer per constant. The jig's Solve lists them.
