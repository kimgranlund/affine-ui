# compose/ context

How to use and change what is in compose/; what is there is in `compose/INDEX.md`. The root `AGENTS.md` routes here: read this file before editing a file in compose/.

## Consume

- **For a person's guide with examples,** read `packages/compose/README.md`.
- **Start from the index:** `node compose/doors/cli.mjs describe` prints every command in a line; `describe <command>` its spelling, `describe <tag>` what the kit says of that tag. Do not read the tables to learn a command.
- **A line** is words, `@ids`, `key=value`, `+on`, `-off`, `"text"`, then `--` and why: `add ui-button @pay "Pay now" to @form variant=primary -- the one action`. Several edits as one transaction: `a ; b`. A set into one edit: `find @home >> ui-button | set $_ size=sm`.
- **Whole pieces in a line** (D235): `field add email @email "Email" in @signup +required` makes the control a kind names in its labelled field; `form add @signup "Sign up" in @home` the form pattern with its submit (`--narrow` for a few short answers); `layout app @home --sidebar` frames a screen in `shell-app`.
- **Ids are yours to give** (`@pay`); without one the session mints it and the script records it. Address by id or by a selector, never by position.
- **`--plan`** on any write prints the diff and whether the line would apply or become a proposal, and keeps nothing.
- **`--json`** on any line, a script or `describe` prints one object instead of text: each line's whole result, and a read's answer as `data`. A new read returns `data` beside its `text`, unless the text is the value (`show`, `export`, `script`).
- **Two files:** `node compose/doors/cli.mjs diff <before> <after>` says what differs from the first document to the second, by id; a changed state is named, not what changed in it. Exit 0 whether they differ or not. It is the door's, as `mcp`, `preview` and `chat` are: `describe` does not list them.
- **A page you have:** `import page.html` makes a screen of it, named by its title. What a document may not hold is left out and listed, with its lines (`left` in the Result); its stylesheets' look is not carried over. A page that does not parse, or that the kit refuses, is refused whole. Only the CLI reads a file; elsewhere give the page itself, in quotes.
- **The gate** refuses a transaction that adds a validator error on any screen in any state, with the kit's own fix; an error that was there before does not block (D210). `check` lists what stands.
- **Callers** are `person`, `agent` and `ci`, set by the door, never by the line. An agent gives a why on every write; its edit that touches more than 40 things and its screen removal become proposals (`proposals`, `accept p1`), which only a person accepts; its `undo` and `redo` are refused (D211).
- **A file** is `{ format: "affine-ui.compose/1", digest, document, script }`. The script is the record: opening replays it and refuses a file whose document does not match (D212). Edit a file through a door, never by hand.
- **Tokens:** `token set` takes a constant of `tokens/registry.ts` and refuses a derived token; `theme export` prints the jig's change set format, which `jig/CONTEXT.md` says how to apply (D208).
- **Bindings and states** resolve at print time: `bind` reads the sample data, a state patches nodes and data, and `show` or `export` writes plain markup for one screen in one state (D207).
- **An export** is a whole page: a screen whose top-level node is a shell takes the viewport (no body margin); a pattern's script (`openDialog`, `toast`, …) is named in a comment for the page's own code, inside a block too, since a block's `uses.patterns` lists more than it wires. `state set … --show` draws a node whose base carries `hidden`.
- **A live screen:** `export @orders as=module` prints a module on the kit's `html.js`: `mount(target, data, { state, go })` draws the screen, `update(data, { state })` only what changed, every state in one module, and a flow calls `go({ to, state, item, event })`. `samples` is the data's shape; the page loads what `css` lists.
- **Where it loads from:** a module imports the packages by name. From a clone `base=` is a folder ending in `/`, and `base=cdn` is refused; the installed package takes no folder: its page links jsDelivr, and so does its module with `base=cdn`.
- **From JS:** `createCompose` in `api.js`: `c.add({ tag, id, parent, attrs }, { why })` runs the line `add` spells and returns its Result; arguments take the row's names (`describe add`), so `in` is `parent`. Several edits as one transaction, one why and one undo: `c.transaction((t) => { t.add({ … }); t.set({ … }); }, { why })` (D234).
- **As an MCP server:** `node compose/doors/cli.mjs <file> mcp`. Every call is the `agent` caller; a person accepts its proposals through the CLI.
- **Design by prompting (D233):** `node compose/doors/cli.mjs <file> preview` serves http://127.0.0.1:4180/, every screen in every state as its export, redrawn whenever the file changes; with the MCP door added to Claude Code, a person asks in words and watches. The preview only reads.
- **The chat (D233):** `node compose/doors/cli.mjs <file> chat` adds a chat in the terminal and the page. Words go to the model (Sonnet at medium effort; `--model=`, `--effort=`), which edits as the `agent` caller; a message starting with `/` is the person's own line (`/undo`, `/accept p1`). Its key, `AFFINE_ANTHROPIC_API_KEY` or `ANTHROPIC_API_KEY`, is read by that process alone and never used for development calls: the tests use a stand-in (`compose/test/chat.test.mjs`).
- **In a page:** `@affine-ui/compose/world.js` (generated, the package's) is `doors/world.mjs`'s twin with fetch and an import map; the check's browser part runs the checkout script through `api.js` from the built packages in three engines, at Node's digest.
- **Without a clone** (D225): `@affine-ui/compose` is this folder as a package, its bin `affine-ui-compose` the CLI; its world comes from `@affine-ui/catalog`, `@affine-ui/kit` and a generated `world.json`, and an export's addresses are the packages on jsDelivr.

## Author

- **Only `ops.js` changes a document.** A command compiles to steps; a door calls `session.run` or `session.dispatch`. A rule a door needs goes in `policy.js` or `gate.js`, not in the door.
- **A new command is one table row** in `commands.js` or `reads.js`: `words`, `params`, `keys`, `flags`, a `summary`, an `example` and `compile` or `run`. The parser, `describe`, the MCP tool list and the tests read the row; nothing else lists commands.
- **A new primitive step** needs a closed schema, hints, an example and an inverse that restores the digest; `compose/test/rules.mjs` fails a row without one. Add its mirror row in `commands.js`, so that an undo prints as a line.
- **A line that reads what may change keeps its steps** (`keeps: 'steps'`, as `import` does): the script holds what it compiled to, so a replay reads no file.
- **Two printers, one meaning:** `print.js` writes a state with its sample data, `module.js` the same as a template with holes. A change to how a bind, a patch or an `each` prints goes in both; `test/module.test.mjs` compares them.
- **Ops stay pure:** ids are minted in the session and passed in, so a replay makes the same document. No clock and no random call in `ops.js` or `commands.js`.
- **A refusal teaches:** `refuse(code, message, teach)` names what is valid and shows a corrected line. A filter that matches nothing is a refusal, never an empty success.
- **A document holds no script:** no `on*`, `style` or `srcdoc` attribute, no script URL, none of `REFUSED_TAGS` (D209). The kit's tokens style it.
- **An op is named verbNoun** with a verb of `VERBS` in `test/rules.mjs`; a command is a verb, or a noun and a verb. Saved scripts hold command words, so a rename breaks them: treat the words as public.
- **The kernel imports nothing outside `compose/`.** Only `doors/world.mjs` reads the repo; the package replaces it with one built from data (`composeWorldText` in `scripts/build/packages.mjs`), so a new field of the world goes in both.
- **The MCP door** answers both protocol eras (`server/discover` for 2026-07-28, `initialize` before it); check modelcontextprotocol.io before changing it, and date the check in the file's head.
- **Each test has its negative control.** A new guard gets a test that fails when the guard is removed; a new test file goes in `FILES` of `scripts/check/compose.mjs`, which fails on one it does not list.
- Then `npm run build && node scripts/touched.mjs`.
