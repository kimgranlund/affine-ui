import { definePattern } from '../../manifest.ts';

/** <div class="scroller">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "scroller",
  summary: "A box as wide as its line that scrolls sideways around something wider than it, a table of many columns, so the page keeps its width.",
  use: "Around one table.table that may be wider than its line: many columns, or a narrow screen.",
  avoid: [
    { when: "The children are separate items in a row or a column the person scrolls along", instead: "ui-list", why: "It draws no row and no gap, and names one region rather than a list of items." },
  ],
  status: "experimental",
  element: "div",
  selector: "div.scroller",
  css: "scroller.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "One table.table. Put its caption inside the table as usual; it scrolls with it." },
  ],
  tokens: [],
  colors: [],
  properties: [
    { name: "--pattern-scroller-scrollbar-width", default: "auto", note: "The box's scrollbar, a keyword of scrollbar-width: thin for a narrow one where the platform has one. The browser draws it, in the colours of the color-scheme in force. Not none: a mouse then has nothing to drag." },
    { name: "--pattern-scroller-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "The ring of the box while it has keyboard focus." },
    { name: "--pattern-scroller-focus-offset", default: "0px" },
  ],
  a11y: { role: "region", name: "From aria-label or aria-labelledby (the caption's id): a box that takes focus needs a name.", keys: ["Tab reaches the box, then what is in it", "Left and Right scroll it while it has focus (the browser's)"] },
  example: "<div class=\"scroller\" role=\"region\" aria-label=\"Revenue by month\" tabindex=\"0\"><table class=\"table\"><thead><tr><th scope=\"col\">Region</th><th scope=\"col\" data-figure>January</th><th scope=\"col\" data-figure>February</th><th scope=\"col\" data-figure>March</th><th scope=\"col\" data-figure>April</th><th scope=\"col\" data-figure>May</th><th scope=\"col\" data-figure>June</th></tr></thead><tbody><tr><td>North</td><td data-figure>12,400</td><td data-figure>13,150</td><td data-figure>12,980</td><td data-figure>14,200</td><td data-figure>15,010</td><td data-figure>15,640</td></tr><tr><td>South</td><td data-figure>9,870</td><td data-figure>10,020</td><td data-figure>11,300</td><td data-figure>11,150</td><td data-figure>12,400</td><td data-figure>12,910</td></tr></tbody></table></div>",
  examples: [
    { title: "With keyboard focus", state: "focus-visible", markup: "<div class=\"scroller\" role=\"region\" aria-label=\"Revenue by month\" tabindex=\"0\"><table class=\"table\"><thead><tr><th scope=\"col\">Region</th><th scope=\"col\" data-figure>January</th><th scope=\"col\" data-figure>February</th><th scope=\"col\" data-figure>March</th><th scope=\"col\" data-figure>April</th><th scope=\"col\" data-figure>May</th><th scope=\"col\" data-figure>June</th></tr></thead><tbody><tr><td>North</td><td data-figure>12,400</td><td data-figure>13,150</td><td data-figure>12,980</td><td data-figure>14,200</td><td data-figure>15,010</td><td data-figure>15,640</td></tr><tr><td>South</td><td data-figure>9,870</td><td data-figure>10,020</td><td data-figure>11,300</td><td data-figure>11,150</td><td data-figure>12,400</td><td data-figure>12,910</td></tr></tbody></table></div>" },
  ],
  notes: [
    "Write all three attributes: tabindex=\"0\", so the person can scroll it with the keyboard (Safari gives a scrolling box no tab stop of its own), and role=\"region\" with a name, so a screen reader says what took focus.",
    "The table stays a table: a scrolling display on the table itself would cost its role in some engines, so the box is an element around it.",
    "It fills its line and never widens what holds it, in a flex or grid parent too. A table narrower than the line fills it, and nothing scrolls.",
    "A table inside div.prose uses the prose's own data-part=\"scroll\" instead.",
    "It clips what leaves its box: a kit popup opened from a cell is in the top layer and is not cut.",
  ],
});
