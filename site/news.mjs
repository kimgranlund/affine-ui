// The last versions of the kit, newest first, one sentence each on what that version did. There is no version log in the repo: each entry is held to git and docs/decisions.md as below,
// and `check` holds the newest to package.json's version. Add an entry when the version moves; do not write one the record cannot show.
//   0.33.0  docs/loops/stack/L-009-rename-recipe-to-pattern-a-prop-s-role-t/result.md (the renames of D45) and docs/loops/stack/L-006-no-negative-margins-anywhere-in-the-kit/result.md (the properties it removed); the L-009 commit changes package.json to 0.33.0.
//   0.32.0  docs/decisions.md D35 ("Version 0.32.0"); commit a130963 (a checkpoint) changes package.json to 0.32.0 and 93d7307, the gated commit, names it.
//   0.31.0  git alone: package.json reads 0.31.0 from commit 9cb9a04 ("S5, the rest of the close") and aa3c19b names it; D30 (the manifest schema) records the change but not the number.
//   0.30.0  docs/decisions.md D26 ("Version 0.30.0"); commit 4ff4449 (the Radix colours). D34 later replaced those scales with the HCT export, with no version change.
/** @type {{ version: string, what: string }[]} */
export const news = [
  { version: '0.33.0', what: 'Breaking renames: a recipe is now a pattern (kit/patterns/, PatternManifest, the ./patterns/* export, the --pattern- properties), a prop\'s role its purpose and a11y.pattern a11y.apgPattern; --button-icon-margin, --button-sm-icon-margin and --join-overlap are gone.' },
  { version: '0.32.0', what: 'A check box, a radio and a switch take the sizes sm, md and lg, and the range takes them by the user\'s rule N.' },
  { version: '0.31.0', what: 'Every manifest is a schema for generating markup: its kinds, what each part accepts, rules with counter-examples, and a validator that reads them.' },
  { version: '0.30.0', what: 'The default colours are the Radix twelve-step scales as light-dark() aliases, so one set of roles serves both schemes (D34 later gave them the HCT values).' },
];
export default news;
