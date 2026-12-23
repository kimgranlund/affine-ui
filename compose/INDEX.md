# compose/

The command kernel (D207): a design is a compose document of screens, nodes, states, flows, sample data and a theme, and every change to it is one line of text that compiles to primitive steps. A person, an agent, a script and CI write the same lines; the kit's validator judges each one before it is kept.

```
document.js      the document's shape, `empty()`, `digest`, the tree and path helpers, `Refusal`
ops.js           `OPS`: the primitive steps, each with a schema, hints, an example and `run`, which returns the new document and its inverse
page.js          a whole HTML page as what a screen can hold, and what was left out, for `import`
commands.js      `EDITS`: the write commands, each a table row that compiles to primitive steps
reads.js         `READS`: the read commands (tree, show, find, check, export, catalog, choose, describe, …)
spell.js         the line grammar: `parse(text, table)` and `spell(command, args, table)`, each the other's inverse
select.js        targets: `@id`, `$handle`, `@scope >> tag[attr=value]`, joined by `+`, `&` and `-`
print.js         a screen in a state as markup, with the line of every node
module.js        a screen as a JavaScript module that draws live data, for `export … as=module`
gate.js          the validator's findings on every screen and state, by node id; `added(before, after)`
diff.js          one diff format, for a plan, a proposal and a history entry
policy.js        who may do what (`POLICY`, `decide`), the settings, the doors and what each can do
session.js       `createSession`: run, plan, undo, redo, proposals, the script, replay, `dispatch` for a tool call
api.js           generated (D63) from registry.json: `createCompose({ world, caller })`, one function per command (reads under `read`), each its compose line
registry.json    generated (D63): every command and primitive step as data, from `TABLE` and `OPS`; the package ships it, index.json links it
doors/world.mjs  what a session reads from the repo: the catalog, the validator, the constants, the themes
doors/store.mjs  a document file: opened by replaying its script, saved whole
doors/cli.mjs    `node compose/doors/cli.mjs <file> '<line>'`, `--plan`, `--json`, `-` for a script on stdin, `mcp`, `diff <before> <after>`, `describe`
doors/mcp.mjs    the MCP server over stdio, four tools (describe, read, plan, edit), hand-written (D209)
doors/model.mjs  the chat's model loop: words in, the Messages API's tool loop over the four tools as the agent, the key read here only (D233)
doors/chat.mjs   `<file> chat`: the preview with a chat panel, and a prompt in the terminal; `/line` is the person's own (D233)
doors/preview.mjs  `<file> preview`: a local page (preview.html) of every screen in every state, redrawn when the file changes (D233)
test/            Node tests, with `rules.mjs` (what every table row is held to) and three recorded scripts: `holes.script.txt` (every kind of bind, patch and flow a module has a hole for), `checkout.script.txt` (a form, two screens) and `app.script.txt` (a shell, a block and patterns), each drawn by the check in three engines
```
