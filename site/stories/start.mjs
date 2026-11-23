export default {
  slug: 'start',
  title: 'Start',
  summary: 'Link three kinds of file and write the tag. There is no build step for the kit.',
  parts: [
    { id: 'link', label: 'Link', blocks: [
      { lede: 'A page links the token files, the stylesheet of each component it uses, and that component\'s define file.' },
      { p: 'The token files come first, then `reset.css`, then each component\'s stylesheet. A define file registers its own tag only, so a container also needs the define files of its items.' },
      { code: { kind: 'html', title: 'The links for a page that uses ui-button', files: true, text: '<link rel="stylesheet" href="tokens/tokens.geometry.css">\n<link rel="stylesheet" href="tokens/tokens.color.css">\n<link rel="stylesheet" href="tokens/tokens.motion.css">\n<link rel="stylesheet" href="tokens/reset.css">\n<link rel="stylesheet" href="kit/components/button/button.css">\n<script type="module" src="kit/components/button/button.define.js"></script>' } },
    ] },
    { id: 'write', label: 'Write', blocks: [
      { p: 'The smallest page body is one tag. Its settings are attributes; the manifest lists them.' },
      { code: { kind: 'html', title: 'A primary button, which passes the validator', validate: 'fragment', text: '<ui-button variant="primary">Save</ui-button>' } },
      { specimens: [{ markup: '<ui-button variant="primary">Save</ui-button>', caption: 'The tag above, 14px', size: 14 }] },
    ] },
    { id: 'size', label: 'Size', blocks: [
      { p: 'The text size of the page or of any element marked `class="scope"` is F. Set a font size on a scope and every control inside it follows.' },
      { code: { kind: 'html', title: 'A region at 22px text', validate: 'fragment', text: '<div class="scope" style="font-size: 22px"><ui-button>Save</ui-button></div>' } },
    ] },
  ],
};
