# L-256 result

Status: done.

Built by the orchestrator from the text L-243 proposed (outside its scope).

- `packages/affine-ui-catalog/README.md`: the package ships one type file, `jsx.d.ts`, and no other `.ts`; a section on `affine-ui-catalog/jsx`: how to reference it in either JSX mode, and that a hyphenated attribute name is not checked.
- `scripts/check.mjs`: the export line's promised list names `jsx.d.ts`, so the README must name it.

Red: with the old README the line fails, "README lacks jsx.d.ts".
