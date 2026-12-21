# L-448: ui-icon's module source (issue #1, step 3): setIconSource('module') imports @affine-ui/icons/<weight>/<name>.js through the page's import map, once per name and weight, never fetches; a change of source asks again for each icon not yet drawn

Status: record.

Asked, in these words: "Review and Build all Issues"

Scope: `kit/components/icon`, `kit/test/icon.test.js`, `kit/test/index.html`, `kit/test/icons`.
