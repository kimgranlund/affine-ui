// <ui-textarea> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A placeholder of several lines", markup: '<ui-textarea aria-label="Note" placeholder="Why it was done, who asked for it, what it replaces, and what is left for someone else to do after it, in as many words as that takes and no more."></ui-textarea>' },
  { title: "A value of several lines", markup: '<ui-textarea aria-label="Note" value="One&#10;two&#10;three&#10;four"></ui-textarea>' },
  { title: "A monospace value, with a padding of its own", markup: '<ui-textarea mono style="--textarea-mono-text-padding: 1em 2em" aria-label="Note" value="One&#10;two&#10;three&#10;four"></ui-textarea>' },
];
export const MOVES = [
  { title: "A textarea of five lines, named by aria-label", shape: 'hug', engines: ['firefox'], reason: "ui-textarea: an empty editable part has no line in Firefox, so the box stands on its lower edge, where the text is, the stand-in, has one" },
  { title: "A monospace textarea", shape: 'hug', engines: ['firefox'], reason: "ui-textarea: an empty editable part has no line in Firefox, so the box stands on its lower edge, where the text is, the stand-in, has one" },
];
