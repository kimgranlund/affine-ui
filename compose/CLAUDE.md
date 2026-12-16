# compose/

The command kernel (D207): a design is a compose document of screens, nodes, states, flows, sample data and a theme, and every change to it is one line of text that compiles to primitive steps. A person, an agent, a script and CI write the same lines; the kit's validator judges each one before it is kept.

```
document.js      the document's shape, `empty()`, `digest`, the tree and path helpers, `Refusal`
ops.js           `OPS`: the primitive steps, each with a schema, hints, an example and `run`, which returns the new document and its inverse
commands.js      `EDITS`: the write commands, each a table row that compiles to primitive steps
reads.js         `READS`: the read commands (tree, show, find, check, export, catalog, choose, describe, …)
spell.js         the line grammar: `parse(text, table)` and `spell(command, args, table)`, each the other's inverse
select.js        targets: `@id`, `$handle`, `@scope >> tag[attr=value]`, joined by `+`, `&` and `-`
print.js         a screen in a state as markup, with the line of every node
gate.js          the validator's findings on every screen and state, by node id; `added(before, after)`
diff.js          one diff format, for a plan, a proposal and a history entry
policy.js        who may do what (`POLICY`, `decide`), the settings, the doors and what each can do
session.js       `createSession`: run, plan, undo, redo, proposals, the script, replay, `dispatch` for a tool call
api.js           generated (D63) from registry.json: `createCompose({ world, caller })`, one function per command (reads under `read`), each its compose line
registry.json    generated (D63): every command and primitive step as data, from `TABLE` and `OPS`; the package ships it, index.json links it
doors/world.mjs  what a session reads from the repo: the catalog, the validator, the constants, the themes
doors/store.mjs  a document file: opened by replaying its script, saved whole
doors/cli.mjs    `node compose/doors/cli.mjs <file> '<line>'`, `--plan`, `-` for a script on stdin, `mcp`, `describe`
doors/mcp.mjs    the MCP server over stdio, four tools (describe, read, plan, edit), hand-written (D209)
test/            Node tests, with `rules.mjs` (what every table row is held to) and a recorded script
```

## Consume

- **Start from the index:** `node compose/doors/cli.mjs describe` prints every command in a line; `describe <command>` its spelling, `describe <tag>` what the kit says of that tag. Do not read the tables to learn a command.
- **A line** is words, `@ids`, `key=value`, `+on`, `-off`, `"text"`, then `--` and why: `add ui-button @pay "Pay now" to @form variant=primary -- the one action`. Several edits as one transaction: `a ; b`. A set into one edit: `find @home >> ui-button | set $_ size=sm`.
- **Ids are yours to give** (`@pay`); without one the session mints it and the script records it. Address by id or by a selector, never by position.
- **`--plan`** on any write prints the diff and whether the line would apply or become a proposal, and keeps nothing.
- **The gate** refuses a transaction that adds a validator error on any screen in any state, with the kit's own fix; an error that was there before does not block (D210). `check` lists what stands.
- **Callers** are `person`, `agent` and `ci`, set by the door, never by the line. An agent gives a why on every write; its edit that touches more than 40 things and its screen removal become proposals (`proposals`, `accept p1`), which only a person accepts (D211).
- **A file** is `{ format: "affine-ui.compose/1", digest, document, script }`. The script is the record: opening replays it and refuses a file whose document does not match (D212). Edit a file through a door, never by hand.
- **Tokens:** `token set` takes a constant of `tokens/registry.ts` and refuses a derived token; `theme export` prints the jig's change set format, which `jig/CLAUDE.md` says how to apply (D208).
- **Bindings and states** resolve at print time: `bind` reads the sample data, a state patches nodes and data, and `show` or `export` writes plain markup for one screen in one state (D207).
- **From JS:** `createCompose` in `api.js`: `c.add({ tag, id, parent, attrs }, { why })` runs the line `add` spells and returns its Result; arguments take the row's names (`describe add`), so `in` is `parent`.
- **As an MCP server:** `node compose/doors/cli.mjs <file> mcp`. Every call is the `agent` caller; a person accepts its proposals through the CLI.
- **In a page:** `@affine-ui/compose/world.js` (generated, the package's) is `doors/world.mjs`'s twin with fetch and an import map; the check's browser part runs the checkout script through `api.js` from the built packages in three engines, at Node's digest.
- **Without a clone** (D225): `@affine-ui/compose` is this folder as a package, its bin `affine-ui-compose` the CLI; its world comes from `@affine-ui/catalog`, `@affine-ui/kit` and a generated `world.json`, and an export's addresses are the packages on jsDelivr.

## Author

- **Only `ops.js` changes a document.** A command compiles to steps; a door calls `session.run` or `session.dispatch`. A rule a door needs goes in `policy.js` or `gate.js`, not in the door.
- **A new command is one table row** in `commands.js` or `reads.js`: `words`, `params`, `keys`, `flags`, a `summary`, an `example` and `compile` or `run`. The parser, `describe`, the MCP tool list and the tests read the row; nothing else lists commands.
- **A new primitive step** needs a closed schema, hints, an example and an inverse that restores the digest; `compose/test/rules.mjs` fails a row without one. Add its mirror row in `commands.js`, so that an undo prints as a line.
- **Ops stay pure:** ids are minted in the session and passed in, so a replay makes the same document. No clock and no random call in `ops.js` or `commands.js`.
- **A refusal teaches:** `refuse(code, message, teach)` names what is valid and shows a corrected line. A filter that matches nothing is a refusal, never an empty success.
- **A document holds no script:** no `on*`, `style` or `srcdoc` attribute, no script URL, none of `REFUSED_TAGS` (D209). The kit's tokens style it.
- **An op is named verbNoun** with a verb of `VERBS` in `test/rules.mjs`; a command is a verb, or a noun and a verb. Saved scripts hold command words, so a rename breaks them: treat the words as public.
- **The kernel imports nothing outside `compose/`.** Only `doors/world.mjs` reads the repo; the package replaces it with one built from data (`composeWorldText` in `scripts/build/packages.mjs`), so a new field of the world goes in both.
- **The MCP door** answers both protocol eras (`server/discover` for 2026-07-28, `initialize` before it); check modelcontextprotocol.io before changing it, and date the check in the file's head.
- **Each test has its negative control.** A new guard gets a test that fails when the guard is removed; a new test file goes in `FILES` of `scripts/check/compose.mjs`, which fails on one it does not list.
- Then `npm run build && npm run check`.
