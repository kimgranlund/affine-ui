# Decisions

Why things are the way they are. Add an entry when you change a constant or a rule; say what was chosen, and what it cost.

| # | Decision | Why | Cost |
|---|---|---|---|
| D1 | Font size is the only input; every length is a line in F. | One number resizes a region; whole pixels follow from integer slopes and offsets. | Small controls are proportionally tighter than large ones. |
| D2 | No rounding anywhere. | Rounding a unit gave heights of 24, 32, 32, 40. A fractional value now means a constant is wrong. | Fractional constants are simply not allowed. |
| D3 | The border is part of the model: H = S + 2I + 2B, and padding is a distance minus the border. | Distances stay true at any border width. | Every padding is a `calc()`. |
| D4 | The scale starts at 10px text with I = 0. | The user's table; H is 14 there. | Under 10px the scale is flat. |
| D5 | One amount (`--mg`) scales margins and gutters. "Density" was removed. | One dial instead of named densities. | Named densities, if wanted, are just named amounts. |
| D6 | Radius is its own line (F − 6), and each level adds or removes one margin. | One corner rule; whole pixels at every level. The earlier rule gave an 18.5px dialog. | Was F − 3 before; not yet confirmed by the user (STATE, open decision 4). |
| D7 | Row gap is its own value, 2M, with a 4px floor. | The gutter (5px) between buttons read as "too tight". | One more constant. |
| D8 | sm and lg are the md scale at F ∓ 2, not per-role steps. | Per-role steps made Sub-heading sm equal Heading sm. | Body sm and lg are 12 and 16, not 13 and 15. |
| D9 | A tier sets the text size (+2, +4) and a space multiplier (×1.5, ×2). | The user asked for 14, 16, 18. With text growing, ×2 and ×4 gave a 184px Brand margin. | Controls grow with the tier: 30, 38, 46. |
| D10 | A tier falls off inward: full at the page, half in a surface, none in a group. | ×4 inside a form put 60px between two inputs. | A second derived multiplier, `--tier-inner`. |
| D11 | Display is the one type role a tier multiplies. | The user wanted Brand display around 100px; no line through 30 at 14px and 100 at 18px is sane. | Content display is 57px by the same rule (STATE, open decision 3). |
| D12 | Components use shadow DOM. | Slots and scoped styles suit templates; tokens inherit through shadow roots. | ARIA on the host does not reach inner controls: it is forwarded. The design plugin's own kit is light DOM. |
| D13 | State is signals; a template hole can hold one. | Updates touch one node; no diffing of whole trees. | A property hole needs a signal, not a function. |
| D14 | The signals kernel is taken unchanged from the design plugin's ui-frameworks kit. | It is tested there (rules K1 to K11). | Fixes go upstream first. |
| D15 | The jig's panel reads a second copy of the tokens, scoped to the panel. | The panel is built from the system but must not move when a dial does. | The tokens appear twice in `jig/dist/jig.html`. |
| D16 | Tokens are CSS, split by group, with a `.ts` manifest each. No DTCG JSON. | CSS is what everything reads; a second format is one more thing to keep in step. | A tool that wants DTCG needs an exporter. |
| D17 | Generated files are committed and checked for staleness. | The jig's single file is what gets published; a fresh clone works without a build. | `npm run build` before every commit that touches a source. |
| D18 | The page's line height is set on `body`, not the root, and never from a token on a scope. | Firefox treats a token-driven `line-height` on an element that declares the registered `--F` as a cycle and voids the tokens; outside a `.scope` every control lost its geometry. | The root element itself has `line-height: normal`. A scope that wants a line height sets it on its children. |
| D19 | A field's label layout (stacked, inline, hidden) comes from its `ui-field-group` through context, and a field's own `layout` wins. No token was added: fields sit a group gap apart, the rule and title use the field gap, and the parent owns the gap between groups. | One attribute sets a whole form; the existing levels already describe the spacing in the forms sketch. | The inline label column (4H) and the rule's colour are in the component, not in `tokens/`, so the jig cannot tune them (STATE, open decisions 6 and 7). |
