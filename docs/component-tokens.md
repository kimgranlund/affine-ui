# A token block in every component stylesheet

Status: record of 2026-11-22. To build as its own loop goal, first after the headless restructure merges. Delete this file when that goal is done.

## What the user asked for

"Make sure components have an intentional block in their CSS file where they declare all their component-specific tokens in a way that is easily overwriteable. A `button` for instance would declare a full stack of `--button-*` tokens, each mapping to global semantic layer, and with fallback defaults (named CSS colors)."

## What the restructure built, and where it falls short

On `loop/headless-kit` each component declares its properties on its bare tag, each over a semantic token with a fallback (named colours for colour), listed in the manifest's `properties`; `check` fails on a token read anywhere else. Short of the ask in three ways:

- The properties share a rule with the layout declarations, several to a line. There is no block.
- A variant or a state redefines the base property inside its own selector; there is no `--button-primary-bg`. Font weight, the disabled opacity and the focus offset are literals.
- The property is declared on the tag, so an ancestor cannot override it: only a rule that targets the tag can.

## Decided by the user, 2026-11-22

**1. A block.** The first rule of every component stylesheet, after its header comment, is the token block: one rule on the bare tag, marked, one declaration per line, holding nothing but tokens. The styling rules follow and read only what the block declares.

**2. A public and a private name.** The kit never declares the public name. The block computes a private one from it, so a page can set the public name anywhere up the tree: on `:root`, a theme class, a toolbar, or the element.

```css
@layer kit {
  /* tokens */
  ui-button {
    --_button-bg: var(--button-bg, var(--color-bench, white));
    --_button-fg: var(--button-fg, var(--color-ink, black));
    --_button-primary-bg: var(--button-primary-bg, var(--color-accent, teal));
  }
  ui-button { background: var(--_button-bg); color: var(--_button-fg); }
  ui-button[variant="primary"] { background: var(--_button-primary-bg); }
}

/* a page, anywhere up the tree */
.toolbar { --button-bg: gold; }
```

**3. The full stack.** Every variant and every state has its own token in the block (`--button-primary-bg`, `--button-pressed-bg`, `--button-quiet-bg`), and so do the structural values that are literals today (`--button-font-weight`, `--button-disabled-opacity`, the focus offset). The button goes from 12 tokens to roughly 25.

## For the planner

- The manifest's `properties` lists the public names with their defaults. `check` compares the block with it, and fails when the block is not the first rule, holds anything but tokens, or a styling rule reads a token or a public name directly.
- Lengths keep their `em` fallbacks; colours keep named colours, which the Radix colour goal revisits.
- The parts rule stands: a component resolves its tokens on its own root and a part inherits them. With public names an ancestor of the component can now set them; a part still cannot.
- `--radius-start` and `--radius-end`, which `ui-join` sets on its children, are already public names of this kind.
- Not decided: the marker's exact text, whether the private prefix is `--_`, and the name scheme for a part's state (`--select-option-active-bg`).
