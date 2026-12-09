// <ui-locale> before and after its script (kit/test/preupgrade.js says what each list holds).
export const MOVES = [
  { title: "Dates in the language's own form", shape: 'hug', reason: "Under dates locale the date picker's text changes at define, from the value's ISO text to the language's form (8.12.2026 against 2026-12-08), so a picker that hugs its text is narrower once the script has run (D130's opt-in; the plan's risk for P12). A picker of set width does not move." },
];
