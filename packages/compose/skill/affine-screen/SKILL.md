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
npx affine-ui-compose design.json 'document rename "Acme sign-in"'
```

A line is one argument in single quotes, after the file's name. The file is made by the first line that changes something; its name is the title of every page. Screens of one product share a file; a screen for something else gets a file of its own.

If npm cannot be reached or Node is older, say so and stop: a page written by hand is not checked.

- `npx affine-ui-compose describe <command>` gives a command's spelling, `describe <tag>` what an element takes. Ask before the first use of each.
- `npx affine-ui-compose design.json choose` says which element to use when.
- More: `node_modules/@affine-ui/compose/README.md` and `node_modules/@affine-ui/catalog/index.json`.

## A new screen

1. Say in a sentence what the screen is for and what the person does on it. Ask only what would change the screen.
2. Look for a command that makes a whole piece (a form, a field, an app frame) before adding elements one by one. An app frame also gives the content its margins; without one it starts at the window's edge. A form of a few short answers, such as a sign-in, can be made narrow, so that it does not stretch over a wide window.
3. Run one line at a time, with an id you choose for whatever you will name again and, after `--`, why. A refused line leaves the design as it was and says what to try or where to look: correct yours and go on.
4. Add the states the screen needs, such as an error or an empty list.

Write real words: labels, messages and data that fit the user's subject. Add no CSS and no script: the kit gives the look, and the design shows each state. What a button does in the product is the app's own code, so tell the user which ones do nothing yet.

## A change to a design that exists

1. Read it: `tree`, `show` for the part in question, and `states`: a state may say other words than the ones you change.
2. Run every line as a plan first. `--plan` stands before the quoted line, never inside it, where it would be read as your reason and the line applied:

   ```bash
   npx affine-ui-compose design.json --plan 'text @save "Send" -- a clearer word'
   ```

3. Read what the plan shows, then choose:
   - The user gave the exact words or values, and the plan shows that change and no other: go on without asking.
   - Anything is unclear, such as a state that says other words, or the plan shows more than the user named: tell them in plain words what would change, and wait for a yes.
4. Run the same lines without `--plan`, and nothing else. A line changed since then needs a new plan, and step 3 again.
5. Tell the user what changed, the old words or value and the new.

Never accept a proposal and never undo another's change on your own: both are the user's.

## Check and hand over

```bash
npx affine-ui-compose design.json check
npx affine-ui-compose design.json 'export @home' > home.html
npx affine-ui-validate home.html
```

Use the screen's own id for `@home`, and export every screen you made or changed. `describe export` says how to export one of its states. Done means that `affine-ui-validate` says 0 errors; its advice on `<html>`, `<head>` and `<body>` needs nothing. Correct the design, not the exported page, and export again.

Give the user both files: the page to open, and `design.json`, which later changes start from. The page loads its styles and scripts from a CDN, so it needs the internet; a viewer that blocks other sites shows it bare. Say what you did not check, such as how it looks in a browser.
