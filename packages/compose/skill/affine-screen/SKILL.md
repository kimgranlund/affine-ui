---
name: affine-screen
description: Make, change and check a screen, form or page with Affine UI, using its published npm packages alone. Use for "make a sign-in screen with Affine UI", "add a field to this design", or when the user gives a Compose design file (design.json). Needs Node 22.18 or later and access to npm. Not for a UI in another kit, and not for work inside the Affine UI repository, which has its own guides.
---

# A screen with Affine UI

A design is a file. You change it one line at a time, and each line is checked before it is kept. The commands and the elements describe themselves: ask them, and do not write either from memory.

## Start

```bash
npm init -y && npm install -D @affine-ui/compose
npx affine-ui-compose describe
```

If npm cannot be reached or Node is older, say so and stop: a page written by hand is not checked.

- `describe <command>` gives a command's spelling, `describe <tag>` what an element takes.
- `npx affine-ui-compose design.json choose` says which element to use when.
- More: `node_modules/@affine-ui/compose/README.md` and `node_modules/@affine-ui/catalog/index.json`.

## A new screen

1. Say in a sentence what the screen is for and what the person does on it. Ask only what would change the screen.
2. Look for a command that makes a whole piece (a form, a field, an app frame) before adding elements one by one.
3. Run one line at a time, each with an id you choose and, after `--`, why. A refused line keeps nothing and shows one that works: read it, correct yours, go on.
4. Add the states the screen needs, such as an error or an empty list.

Write real words: labels, messages and data that fit the user's subject. Add no CSS and no script; how it looks comes from the kit.

## A change to a design that exists

1. Read it: `tree`, and `show` for the part in question.
2. Run every line with `--plan` first. It keeps nothing.
3. Tell the user in plain words what would change, and wait for a yes.
4. After the yes, run the same lines without `--plan`. A line changed since then needs a new plan and a new yes.

Never accept a proposal and never undo another's change on your own: both are the user's.

## Check and hand over

```bash
npx affine-ui-compose design.json check
npx affine-ui-compose design.json 'export @home' > home.html
npx affine-ui-validate home.html
```

Use the screen's own id for `@home`, and export every screen you made or changed. Done means that `affine-ui-validate` says 0 errors; correct the design, not the exported page, and export again.

Give the user both files: the page to open, and `design.json`, which later changes start from. The page loads its styles and scripts from a CDN, so it needs the internet; a viewer that blocks other sites shows it bare. Say what you did not check, such as how it looks in a browser.
