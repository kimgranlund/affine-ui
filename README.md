# Affine UI

A UI system where every length is a line of the font size: tokens, a kit of light-DOM web components with one CSS file each, and a jig that tunes them.

```bash
npm install
npm run build
npm run check
npm run serve      # then open /demo/ or /jig/dist/jig.html
```

- `tokens/` the system · `kit/` the components · `jig/` the tuning panel · `demo/` an example page
- How it works: `docs/model.md`. Why: `docs/decisions.md`. Where work stands: `docs/STATE.md`.
- Working in this repo with Claude Code: start from `CLAUDE.md`. Each folder has its own.

Credits: the signals kernel is from the design plugin's ui-frameworks kit. Icons are Phosphor (MIT), loaded by name from jsDelivr at run time.
