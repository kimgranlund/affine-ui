export default {
  slug: 'manifest',
  title: 'The manifest is the contract',
  summary: 'A component is its manifest: what it takes, holds, fires and names. Read the manifest, not the source, and check markup against it.',
  parts: [
    { id: 'what', label: 'What it holds', blocks: [
      { lede: 'Each component has one file that says what it is: `<id>/<id>.manifest.ts`.' },
      { p: 'It lists the settings with their types and defaults, the parts a author writes and what each accepts, the events, the states, the accessibility role and keys, the properties that restyle it, and the rules for using it. `npm run check` compares the manifest with the class and the stylesheet, so they cannot drift.' },
    ] },
    { id: 'one', label: 'One manifest', blocks: [
      { p: 'The switch\'s settings, as its manifest holds them and as this site prints them.' },
      { table: { component: 'switch', id: 'settings' } },
      { figure: 'The settings of ui-switch: every row is a line of its manifest.' },
    ] },
    { id: 'check', label: 'Check markup', blocks: [
      { p: 'A model or a person writes markup from `kit/catalog.md`, which is generated from the manifests. The validator reads the same catalog and refuses a value the manifest does not allow.' },
      { code: { kind: 'sh', title: 'Check a file', text: 'npm run validate -- page.html' } },
      { code: { kind: 'html', title: 'A switch with its text, which passes', validate: 'fragment', text: '<ui-switch name="notify" checked>Send me notifications</ui-switch>' } },
    ] },
  ],
};
