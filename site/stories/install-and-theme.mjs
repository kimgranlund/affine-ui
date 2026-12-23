import pkg from '../../package.json' with { type: 'json' };

// The CDN samples name this version, so a release moves them with it.
const cdn = (name) => `https://cdn.jsdelivr.net/npm/@affine-ui/${name}@${pkg.version}`;

export default {
  slug: 'install-and-theme',
  title: 'Install and theme',
  summary: 'Add Affine to a page from a CDN or from npm, then link one file that changes its sizes, colours and shadows.',
  parts: [
    { id: 'cdn', label: 'From a CDN', blocks: [
      { lede: 'With no build, a page links one token file, then a stylesheet and a define file for each component it uses.' },
      { p: 'Save this as a file and serve it; a page opened from disk cannot load modules. Keep both packages at the same version.' },
      { code: { kind: 'html', title: 'A whole page, from the CDN', text: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My page</title>
  <script type="importmap">
    { "imports": { "@affine-ui/kit/": "${cdn('kit')}/" } }
  </script>
  <link rel="stylesheet" href="${cdn('tokens')}/all.css">
  <link rel="stylesheet" href="${cdn('tokens')}/fonts.css">
  <link rel="stylesheet" href="${cdn('kit')}/components/button/button.css">
  <script type="module">
    import '@affine-ui/kit/components/button/button.define.js';
  </script>
</head>
<body>
  <ui-button variant="primary">Save</ui-button>
</body>
</html>` } },
    ] },
    { id: 'npm', label: 'From npm', blocks: [
      { p: 'With a bundler, install the two packages and import the same files by name.' },
      { code: { kind: 'sh', title: 'Install', text: 'npm install @affine-ui/tokens @affine-ui/kit' } },
      { code: { kind: 'js', title: 'main.js', text: `import '@affine-ui/tokens/all.css';
import '@affine-ui/tokens/fonts.css';
import '@affine-ui/kit/components/button/button.css';
import '@affine-ui/kit/components/button/button.define.js';` } },
      { p: 'Leave out `fonts.css` to use your own faces: it loads Inter, Inter Tight and IBM Plex Mono from Google Fonts.' },
    ] },
    { id: 'theme', label: 'Your theme', blocks: [
      { p: 'A theme is one stylesheet that sets only what it changes, under a name of your choice. The name goes on the root element, and the file, here `mine.css`, is linked after the token files.' },
      { code: { kind: 'css', title: 'mine.css', text: `:root[data-affine-theme="mine"] {
  font-size: 16px;
  --control-margin-offset: 1px;
  --radius-offset: -2px;
  --color-accent-9: light-dark(#0b5563, #5cc3d6);
}` } },
      { code: { kind: 'html', title: 'With the CDN: the name on the root, the file after the tokens', text: `<html lang="en" data-affine-theme="mine">

<link rel="stylesheet" href="${cdn('tokens')}/all.css">
<link rel="stylesheet" href="mine.css">` } },
      { p: 'With a bundler, the name goes on the root the same way, and `main.js` imports the file after the tokens.' },
      { code: { kind: 'js', title: 'With npm: the same order, and the same name on the root', text: `import '@affine-ui/tokens/all.css';
import './mine.css';` } },
      { p: 'The font size sets every length, so start there. A page takes one theme at a time, and a constant left out keeps its default.' },
      { link: { to: '/tokens', text: 'Tokens', then: 'lists every constant a theme can set, with its default and what it does.' } },
    ] },
    { id: 'make', label: 'Get a theme file', blocks: [
      { p: 'A whole colour scale is 24 steps and a shadow has several layers, so those are better made than typed.' },
      { link: { to: '/prototypes', text: 'Prototypes', then: 'has a token editor: set sizes, colours and shadows against the live kit, then press Copy theme CSS for a finished file, or copy its JSON.' } },
      { p: 'That JSON is short enough to write by hand and to keep in your project. Each colour is one value, and its whole scale is made from it.' },
      { code: { kind: 'json', title: 'design.json', text: `{
  "F": "16px",
  "accent": "#0f766e",
  "neutral": "sage",
  "curvature": 0.5
}` } },
      { p: 'This command writes the theme file from it, so a change to the design is one line. It also takes a change set from the jig, which holds constants and no colours.' },
      { code: { kind: 'sh', title: 'The theme file, from the design', text: 'npx --yes -p @affine-ui/tokens affine-ui-theme design.json --id mine > mine.css' } },
      { p: 'A build or a page can make the same theme itself, as text.' },
      { code: { kind: 'js', title: 'The same theme, from JavaScript', text: `import { themeCss, themeAttributes } from '@affine-ui/tokens/theme.js';

const design = { F: '16px', accent: '#0f766e', neutral: 'sage', curvature: 0.5 };
const css = themeCss(design, { id: 'mine' });
const root = themeAttributes(design, { id: 'mine' }); // what <html> carries` } },
      { link: { to: '/themes', text: 'Themes', then: 'shows the themes that ship with the tokens. Each is a file under `themes/`, linked the same way.' } },
    ] },
    { id: 'attributes', label: 'Scheme and material', blocks: [
      { p: 'These are attributes on the root, not values in the file. The page follows the reader\'s light or dark setting unless `data-theme` forces one, and `data-material` changes what surfaces are made of.' },
      { code: { kind: 'html', title: 'A theme, always dark, with physical surfaces', text: '<html lang="en" data-affine-theme="mine" data-theme="dark" data-material="physical">' } },
      { link: { to: '/materials', text: 'Materials', then: 'compares the materials.' } },
    ] },
  ],
};
