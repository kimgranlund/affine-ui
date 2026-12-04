// <ui-textarea> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A placeholder of several lines", markup: '<ui-textarea aria-label="Note" placeholder="Why it was done, who asked for it, what it replaces, and what is left for someone else to do after it, in as many words as that takes and no more."></ui-textarea>' },
  { title: "A value of several lines", markup: '<ui-textarea aria-label="Note" value="One&#10;two&#10;three&#10;four"></ui-textarea>' },
  { title: "A monospace value, with a padding of its own", markup: '<ui-textarea mono style="--textarea-mono-text-padding: 1em 2em" aria-label="Note" value="One&#10;two&#10;three&#10;four"></ui-textarea>' },
];
