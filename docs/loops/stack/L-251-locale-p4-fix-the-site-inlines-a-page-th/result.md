# L-251 result

Status: done.

Built by the orchestrator, after L-230's builder found two things outside its scope.

- `scripts/lib.mjs`: `siteHtml()` refused any page template holding `</script`, so the `ui-locale` sheet (its example and specimen hold a JSON phrases part) could not be built. The guard is now `pageScriptProblem(templates)`, exported. It lets through a script whose type is `application/json`, which never runs, and refuses any other script or a `</script` with no opening tag of its own.
- `scripts/check.mjs`: `NOT_EXPRESSIBLE` names `locale-phrases-json` (the text of a script part) and `locale-not-between` (what sits between a kit parent and its part). A new static line runs `pageScriptProblem` over six fixtures: no script, one JSON script, two (one in single quotes), a plain script, a module script, and a stray `</script`.
- `demo/demo.js`: L-230's define import, carried in this scope.

Red: with the old rule put back in `pageScriptProblem`, the line fails on both JSON fixtures ("refused: a page holds </script and cannot be inlined"). The static check of the tree with L-230 is 0 FAIL.

Pick, not confirmed: only `type="application/json"` passes, not `application/ld+json` or other data types.
