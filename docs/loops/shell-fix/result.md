# shell-fix result

Findings 1, 2 and 4 of the review, fixed in `kit/shells/app/app.css`:

- A hidden sidebar no longer counts: `shell-app:has(> shell-app-sidebar:not([hidden]))`, so main spans the shell.
- A hidden header no longer counts: `shell-app:has(> header:not([hidden]))`.
- `shell-app > [hidden] { display: none !important }` so a hidden header, main or sidebar takes no space.

Three tests in `kit/test/shell-app.test.js`, red then green in Chromium, Firefox and WebKit (red proof: the three CSS changes and `align-items: center` removed together):
- a hidden sidebar at 2000px and 700px: main spans the shell;
- a hidden header, then a hidden main: no space, main at the top;
- the header's content is centred, and header and main share the second column.

Sentences added to app.js, app.manifest.ts and sidebar.manifest.ts as briefed.
