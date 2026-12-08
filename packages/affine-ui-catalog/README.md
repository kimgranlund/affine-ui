# affine-ui-catalog

What a model or a generator reads about `affine-ui` (the runtime package, same version): every component's, pattern's, block's and shell's manifest, the registries, the type files they use, the generated `catalog.json` and `catalog.md`, and a markup validator.

```bash
npx affine-ui-validate page.html            # a document
npx affine-ui-validate --fragment snippet.html
cat page.html | npx affine-ui-validate -
```

It prints one `error` or `advice` line each and exits 0 with no error, 1 with an error, 2 if it could not run. It reads `catalog.json` beside it.

- `affine-ui-catalog/catalog.json` and `catalog.md`: the catalog; `kit/` and `tokens/`: the manifests and registries as `.ts` files Node 22.18 or later runs directly.
- Peer dependency: `affine-ui` at the same version.
