# @affine-ui/compose

**Start at [`@affine-ui/catalog/index.json`](https://cdn.jsdelivr.net/npm/@affine-ui/catalog@__VERSION__/index.json)**: every component, pattern, block and shell, when to use it, the files it loads, what it needs at run time, and a whole page that loads any of them with no bundler.

Compose is the command kernel of Affine UI: a design is a document of screens, nodes, states, flows, sample data and a theme, and every change to it is one line of text. A person, an agent, a script and CI write the same lines, and the kit's validator (from `@affine-ui/catalog`, same version) judges each one before it is kept. It runs in Node, with a CLI and an MCP server over stdio, and in Node or a page through its typed API.

## Install

```bash
npm install -D @affine-ui/compose
```

It brings `@affine-ui/catalog` (the catalog and the validator it checks against) and `@affine-ui/kit` (its A2UI adapter) at the same version.

## Quick start

```bash
npx affine-ui-compose describe
npx affine-ui-compose design.json 'screen add @home "Home" -- the first screen'
npx affine-ui-compose design.json 'add ui-button @save "Save" in @home variant=primary -- the one action'
npx affine-ui-compose design.json 'export @home'
```

`describe` prints every command in a line, and `describe <command>` its spelling. A line is words, `@ids`, `key=value`, `"text"`, then `--` and why. `--plan` before a line prints what it would change and keeps nothing; `-` reads lines from the standard input. `export` prints one screen as a whole page whose stylesheets and scripts are the packages' files on jsDelivr at this version. Exit 0: every line ran; 1: a line was refused, with why and a line that works on the standard error; 2: it could not run.

For a script or CI, `--json` prints one JSON object on the standard output, whatever happens, with the same exit codes:

```bash
npx affine-ui-compose design.json --json 'tree @home'
```

It holds `ok`, `file`, `digest` (the document's content in sixteen hex digits), `notes` and `results`. Each line has one result, the object the typed API returns: a write has its `diff`, a read its answer as `data` (all of it, where the text is cut short), a refused line its `error`. `show`, `export` and `script` answer in `text` alone. Where the command could not run, the object is `ok: false` with `failed`, the reason.

To put a screen in your app with your own data, export it as a module:

```bash
npx affine-ui-compose design.json 'export @home as=module' > home.js
```

```js
import { mount, samples } from './home.js';

const screen = mount(document.querySelector('main'), samples.base, { go: ({ to, item }) => console.log(to, item) });
screen.update({ user: { name: 'Ada' } });
```

`mount` draws the screen from the data you give, in the shape of the design's sample data (`samples`). `update` draws only what changed, so what a person has typed, the focus and each row of a list stay (a row by its item's `id`); `update(data, { state: 'empty' })` draws another state, and `remove()` takes the screen away. A path your data does not hold draws nothing. A flow of the design calls `go` with the screen it leads to, and with the row's `item` inside a list. The module imports `@affine-ui/kit` by name, for a bundler or an import map; add `base=cdn` and it imports from jsDelivr, for a page with neither. It loads no stylesheet: load what `css` lists, and give `<html>` the attributes in `root`. `view(data, { state })` is the same screen as a template of the kit's `html.js`.

To start from a page you already have, import it:

```bash
npx affine-ui-compose design.json 'export @home' > home.html
npx affine-ui-compose pages.json 'import home.html "Start" as @start'
```

`import` makes a screen of the whole page. The name and the id are yours to give; without them (`import home.html`) both come from the page's `<title>`. A design holds no script and no style, so `<script>`, `<style>`, `style=`, `onclick=` and the like are left out, and the answer lists each with its line. Classes and addresses stay as written, but for those on `<html>` and `<body>` and an address that runs a script; what a stylesheet did to them does not come along. A page with an unclosed tag, or with an element the kit refuses, is refused whole; `affine-ui-validate`, from `@affine-ui/catalog`, lists every fault with its line. The design keeps what it made, not the page, so the page can change or go. `--plan` before `import` shows what would be added and left out.

To review a change, compare two files:

```bash
npx affine-ui-compose other.json 'screen add @home "Start"'
npx affine-ui-compose diff design.json other.json
```

`diff` prints what differs from the first file to the second, a line each: `+` added, `-` removed, `>` moved, `~` changed. It names things by id, so it fits two versions of one design; two designs made apart share few ids. With `--json` it prints `ok`, `same`, `files` (each with its digest), `notes` and `diff`. It exits 0 whether they differ or not, and 2 where a file cannot be read. Against the last commit, on macOS or Linux: `git show HEAD:design.json | npx affine-ui-compose diff /dev/stdin design.json` (npx does not hand a shell's `<(…)` file on, so pipe it).

## For an agent: the MCP server

```bash
npx affine-ui-compose design.json mcp
```

serves the file over stdio with four tools: `describe`, `read`, `plan` and `edit`. Every call is the `agent` caller: an edit gives its why, and one that touches more than 40 things, or removes a screen, becomes a proposal that a person accepts from the CLI (`proposals`, then `accept p1`). Undo and redo are yours too: an agent's is refused.

## Design by prompting: Claude Code and the live preview

```bash
claude mcp add affine-compose -- npx affine-ui-compose design.json mcp
npx affine-ui-compose design.json preview
```

The first line gives Claude Code (or any MCP client, with its own command) the four tools on `design.json`; the second serves a page on this machine, port 4180 (it prints the address), that draws every screen of the file in every state and redraws whenever the file changes, whoever changed it. Then ask in words: "a sign-up screen with email, password and a primary button, and an error state". Each edit the agent makes is checked against the kit before it is kept, and the page shows it at once, with who made it and why. `--port=N` serves on another port; Ctrl+C stops it.

Without an agent, the chat brings its own: with an Anthropic API key in the shell (`ANTHROPIC_API_KEY`), `affine-ui-compose design.json chat` serves the same page with a chat panel and takes your words in the terminal too. The model (Sonnet at medium effort; `--model=haiku`, `--effort=low|high`) edits as an agent, so its large edits wait for you; a message that starts with `/` is your own line, such as `/undo` or `/accept p1`. The key is read by that process alone and never reaches the page.

## For a program: the typed API

```js
import { createCompose } from '@affine-ui/compose/api.js';
import { loadWorld } from '@affine-ui/compose/doors/world.mjs';

const c = createCompose({ world: await loadWorld(), caller: 'person' });
c.screenAdd({ id: 'home', name: 'Home' });
c.add({ tag: 'ui-button', id: 'save', text: 'Save', parent: 'home', attrs: { variant: 'primary' } }, { why: 'the one action' });
c.read.tree();
```

In a page, import `loadWorld` from `@affine-ui/compose/world.js` instead, with an import map that maps `@affine-ui/compose/`, `@affine-ui/catalog/` and `@affine-ui/kit/` to the packages' folders; it fetches the catalog and `world.json`.

One function per command, named by its words (`screen add` is `screenAdd`; a read is under `read`), with its arguments by the names `describe <command>` prints. Each call is the same compose line the CLI and the MCP server run, and returns the same result: `ok`, `kind`, `diff`, `error` with a line that works. A refusal is returned, never thrown. `{ plan: true }` says what would change and keeps nothing.

## Which file for what

| File | What it is |
|---|---|
| `doors/cli.mjs` | The bin `affine-ui-compose`: argv becomes lines; `mcp` serves the MCP door; `preview` the live page; `chat` the page with a chat. |
| `doors/mcp.mjs` | The MCP server over stdio, both protocol eras. |
| `doors/chat.mjs`, `doors/model.mjs` | `chat`: the chat in the terminal and the page, and its model loop over the four tools. |
| `doors/preview.mjs`, `doors/preview.html` | `preview`: a local page of every screen in every state, redrawn on each change of the file. |
| `doors/store.mjs` | A document file: opened by replaying its script, saved whole. |
| `doors/world.mjs` | What a document stands in: the catalog and the validator from `@affine-ui/catalog`, the A2UI adapter from `@affine-ui/kit`, and `world.json`. |
| `world.json` | The token constants, the themes with their root attributes and what each sets, and the A2UI tables, generated from the repository. |
| `api.js` | `createCompose`: the typed JS API, one function per command, generated from `registry.json`. |
| `world.js` | `loadWorld()` for a page or a bundler: `world.json` and the catalog fetched, the validator and the A2UI adapter imported; the twin of `doors/world.mjs`. |
| `registry.json` | Every command and primitive step as data: its words, arguments, summary and example, and the hashes a script's head carries; generated from the table the CLI and the MCP server read. |
| `session.js` | `createSession`: run, plan, undo, redo, proposals, the script, `dispatch` for a tool call. |
| `document.js` | The document's shape, `empty()`, `digest`, `Refusal`. |
| `ops.js`, `commands.js`, `reads.js` | The primitive steps, the write commands and the read commands, each a table row. |
| `module.js` | A screen as a JavaScript module that draws live data: what `export … as=module` prints. |
| `page.js` | A whole HTML page as what a screen can hold, and what was left out: what `import` reads. |
| `spell.js`, `select.js`, `print.js`, `gate.js`, `diff.js`, `policy.js` | The line grammar, targets, printing a screen in a state, the validator's gate, the diff format, who may do what. |
| `llms.txt` | Where to start: the catalog's index first, then this package's main files and the other packages' `llms.txt`. |
| `CHANGELOG.md` | What changed in each version. |

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples and the route for coding agents.
